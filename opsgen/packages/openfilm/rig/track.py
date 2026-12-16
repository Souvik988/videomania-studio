"""Point / box tracking for OpsGen Rig: follow something in a video and write its position per frame.

python track.py VIDEO --box x,y,w,h [--from 0] [--to END] [--fps 30] [--comp W,H] --out track.json

The box is in video pixels; the output points are the box centre, scaled into the comp size when --comp is given
(the video is assumed to fill the comp with object-fit: cover). A rig layer with {"track": {"src": "track.json"}}
then follows the tracked thing.

How: corner features inside the box followed by pyramidal Lucas-Kanade optical flow, checked forward-backward, the
box moved by the median motion and the features found again when too few survive (works with plain opencv-python).
CSRT is used instead when this OpenCV has it. A lost frame keeps the last good point.
"""
import argparse, json, sys

import cv2
import numpy as np


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("--box", required=True); ap.add_argument("--out", required=True)
    ap.add_argument("--from", dest="t0", type=float, default=0.0); ap.add_argument("--to", dest="t1", type=float, default=None)
    ap.add_argument("--fps", type=float, default=30.0); ap.add_argument("--comp", default=None)
    a = ap.parse_args()
    cap = cv2.VideoCapture(a.video)
    vfps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    vw, vh = cap.get(cv2.CAP_PROP_FRAME_WIDTH), cap.get(cv2.CAP_PROP_FRAME_HEIGHT)
    cap.set(cv2.CAP_PROP_POS_MSEC, a.t0 * 1000)
    ok, frame = cap.read()
    if not ok: sys.exit("cannot read the video at --from")
    x, y, w, h = (float(v) for v in a.box.split(","))
    csrt = getattr(cv2, "TrackerCSRT_create", None)
    tracker = csrt() if csrt else None
    if tracker: tracker.init(frame, (int(x), int(y), int(w), int(h)))
    lk = dict(winSize=(21, 21), maxLevel=3, criteria=(cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 30, 0.01))

    def features(gray, bx):
        m = np.zeros_like(gray); x0, y0 = max(0, int(bx[0])), max(0, int(bx[1]))
        m[y0:int(bx[1] + bx[3]), x0:int(bx[0] + bx[2])] = 255
        return cv2.goodFeaturesToTrack(gray, maxCorners=120, qualityLevel=0.01, minDistance=5, mask=m)

    prev = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    box = [x, y, w, h]
    pts = features(prev, box)
    sx = sy = 1.0; ox = oy = 0.0
    if a.comp:
        cw, ch = (float(v) for v in a.comp.split(","))
        s = max(cw / vw, ch / vh); sx = sy = s; ox = (cw - vw * s) / 2; oy = (ch - vh * s) / 2
    out, lost = [], 0
    end = a.t1 if a.t1 is not None else cap.get(cv2.CAP_PROP_FRAME_COUNT) / vfps
    n_out = max(1, int((end - a.t0) * a.fps))
    vt = a.t0
    centre = lambda b: [round((b[0] + b[2] / 2) * sx + ox, 2), round((b[1] + b[3] / 2) * sy + oy, 2)]
    last = centre(box)
    for i in range(n_out):
        want = a.t0 + i / a.fps
        while vt + 1 / vfps <= want + 1e-6:
            ok, frame = cap.read(); vt += 1 / vfps
            if not ok: break
        if not ok: break
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        good = False
        if tracker:
            good, b = tracker.update(frame)
            if good: box = list(b)
        elif pts is not None and len(pts) >= 4:
            nxt, st, _ = cv2.calcOpticalFlowPyrLK(prev, gray, pts, None, **lk)
            back, st2, _ = cv2.calcOpticalFlowPyrLK(gray, prev, nxt, None, **lk)
            fb = np.linalg.norm((pts - back).reshape(-1, 2), axis=1)
            keep = (st.reshape(-1) == 1) & (st2.reshape(-1) == 1) & (fb < 1.0)
            if keep.sum() >= 4:
                d = np.median((nxt - pts).reshape(-1, 2)[keep], axis=0)
                box = [box[0] + float(d[0]), box[1] + float(d[1]), box[2], box[3]]
                pts = nxt[keep].reshape(-1, 1, 2)
                good = True
            if keep.sum() < 25:
                pts = features(gray, box)
        if good: last = centre(box)
        else: lost += 1
        out.append(last)
        prev = gray
    json.dump({"fps": a.fps, "from": a.t0, "points": out, "lost": lost, "video": a.video, "method": "csrt" if tracker else "lk"}, open(a.out, "w"))
    print(f"{len(out)} points, {lost} lost ({'CSRT' if tracker else 'optical flow'}) -> {a.out}")


if __name__ == "__main__":
    main()
