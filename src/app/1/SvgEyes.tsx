"use client";

import { useRef } from "react";
import { ease, useEyeMotion } from "./useEyeMotion";

// Path data copied from the site logo, with the inner edge each pupil used
// to hang from rounded off so the round pupil sits in a smooth opening
const leftEye =
  "M12.3138 15.4526C12.3138 18.1621 12.2715 21.4643 11.8481 24.8089C11.5518 27.1797 10.9591 29.4658 9.73132 31.5826C9.26562 32.3447 8.71526 33.0644 8.03788 33.6571C6.25977 35.1812 4.01597 35.1388 2.2802 33.5301C1.51815 32.8527 1.05246 32.006 0.713769 31.0746C0.29041 29.8468 0.121066 28.5344 0.0787304 27.222C-0.132949 22.3534 0.0787304 17.4847 0.756105 12.6584C1.01012 10.9227 1.34881 9.1869 1.94151 7.49347C2.36487 6.26572 2.91524 5.12265 3.67728 4.10659C4.43933 3.09053 5.41306 2.32848 6.68313 1.9898C7.27584 1.86279 7.8262 1.90512 8.41891 1.9898C10.0277 2.28615 10.9591 3.21754 11.4671 4.74163C11.9328 6.01171 12.1445 7.32412 12.1868 8.63653C12.2291 10.711 12.2715 12.7855 12.3138 15.4526ZM9.68898 12.9548C9.73132 12.7855 9.73132 12.6584 9.73132 12.5314C9.73132 11.219 9.77365 9.90661 9.73132 8.63653C9.68898 7.78982 9.56198 6.9431 9.43497 6.13872C9.3503 5.67302 9.09628 5.20733 8.92694 4.74163C8.58825 3.89491 7.36051 3.6409 6.6408 4.2336C6.13277 4.65696 5.70941 5.12265 5.45539 5.71536C5.07437 6.51974 4.73568 7.36646 4.48167 8.21318C3.84663 10.6263 3.55028 13.0818 3.3386 15.5373C3.12692 18.1198 2.99991 20.7446 2.91524 23.3694C2.83056 25.2322 2.8729 27.1373 3.12692 29.0001C3.21159 29.6775 3.38093 30.3549 3.67728 30.9899C4.524 32.5987 5.92109 32.768 7.06416 31.3709C7.57219 30.7782 7.86854 30.1008 8.12255 29.3811C8.58825 28.1111 8.84226 26.7986 9.01161 25.4862C9.09628 24.9359 9.13862 24.3855 9.18095 23.8351C9.75 20.3 9.85 16.4 9.68898 12.9548Z";

const rightEye =
  "M19.2992 23.2424C19.4685 19.9826 19.7226 16.6804 20.1459 13.4628C20.4423 11.346 20.6963 9.27157 21.1196 7.19711C21.3313 5.96936 21.7547 4.78396 22.178 3.59855C22.3897 2.92118 22.7707 2.28614 23.1518 1.69344C23.4481 1.27008 23.8291 0.93139 24.2525 0.592703C24.6759 0.21168 25.2262 0 25.7766 0C27.5547 0.0846718 29.2481 0.381023 30.2219 2.15913C30.7299 3.09052 31.1532 4.02191 31.3649 5.03797C31.7883 6.94309 32 8.89054 32 10.838C32 15.2833 31.6189 19.6862 30.4759 24.0045C30.0102 25.8249 29.3328 27.5183 28.2321 29.0001C27.6817 29.7198 27.089 30.3549 26.3693 30.9052C23.6175 32.9373 20.1882 31.0322 19.5532 28.3227C19.4262 27.6877 19.3415 27.0527 19.3415 26.4176C19.2992 25.4016 19.2992 24.3008 19.2992 23.2424ZM29.3328 12.4891C29.3751 12.1504 29.4175 11.9387 29.3751 11.727C29.2481 9.99128 29.2058 8.2555 28.9941 6.51973C28.9094 5.67301 28.6131 4.82629 28.3591 4.02191C28.1051 3.21753 27.47 2.66716 26.708 2.32848C26.2846 2.1168 25.9036 2.20147 25.6072 2.54015C25.3956 2.79417 25.1839 3.09052 25.0145 3.38687C24.7605 3.97958 24.5065 4.57228 24.3372 5.16498C23.8291 6.81608 23.5751 8.55186 23.3211 10.2876C22.8131 13.8862 22.3897 17.5271 22.178 21.168C22.051 23.0307 22.0087 24.9359 21.924 26.7986C21.924 27.222 21.9664 27.6877 22.0934 28.0687C22.5167 29.3811 23.9138 29.8045 25.0145 28.9578C25.2686 28.7884 25.5226 28.5344 25.6919 28.2804C26.0729 27.7724 26.454 27.2643 26.7503 26.6716C27.47 25.3169 27.851 23.8351 28.1897 22.311C28.2321 22.184 28.1897 22.057 28.1897 21.8877C28.95 19.2 29.45 15.6 29.3328 12.4891Z";

const leftEyeOpening =
  "M9.68898 12.9548C9.73132 12.7855 9.73132 12.6584 9.73132 12.5314C9.73132 11.219 9.77365 9.90661 9.73132 8.63653C9.68898 7.78982 9.56198 6.9431 9.43497 6.13872C9.3503 5.67302 9.09628 5.20733 8.92694 4.74163C8.58825 3.89491 7.36051 3.6409 6.6408 4.2336C6.13277 4.65696 5.70941 5.12265 5.45539 5.71536C5.07437 6.51974 4.73568 7.36646 4.48167 8.21318C3.84663 10.6263 3.55028 13.0818 3.3386 15.5373C3.12692 18.1198 2.99991 20.7446 2.91524 23.3694C2.83056 25.2322 2.8729 27.1373 3.12692 29.0001C3.21159 29.6775 3.38093 30.3549 3.67728 30.9899C4.524 32.5987 5.92109 32.768 7.06416 31.3709C7.57219 30.7782 7.86854 30.1008 8.12255 29.3811C8.58825 28.1111 8.84226 26.7986 9.01161 25.4862C9.09628 24.9359 9.13862 24.3855 9.18095 23.8351C9.75 20.3 9.85 16.4 9.68898 12.9548Z";

const rightEyeOpening =
  "M29.3328 12.4891C29.3751 12.1504 29.4175 11.9387 29.3751 11.727C29.2481 9.99128 29.2058 8.2555 28.9941 6.51973C28.9094 5.67301 28.6131 4.82629 28.3591 4.02191C28.1051 3.21753 27.47 2.66716 26.708 2.32848C26.2846 2.1168 25.9036 2.20147 25.6072 2.54015C25.3956 2.79417 25.1839 3.09052 25.0145 3.38687C24.7605 3.97958 24.5065 4.57228 24.3372 5.16498C23.8291 6.81608 23.5751 8.55186 23.3211 10.2876C22.8131 13.8862 22.3897 17.5271 22.178 21.168C22.051 23.0307 22.0087 24.9359 21.924 26.7986C21.924 27.222 21.9664 27.6877 22.0934 28.0687C22.5167 29.3811 23.9138 29.8045 25.0145 28.9578C25.2686 28.7884 25.5226 28.5344 25.6919 28.2804C26.0729 27.7724 26.454 27.2643 26.7503 26.6716C27.47 25.3169 27.851 23.8351 28.1897 22.311C28.2321 22.184 28.1897 22.057 28.1897 21.8877C28.95 19.2 29.45 15.6 29.3328 12.4891Z";

// Per eye geometry in viewBox units. center is the middle of the opening,
// which the lids close toward; rest is where the pupil's middle sits in the
// logo pose, on the right wall so the eyes look right; slope follows the
// lean of each hand drawn eye so the pupil slides along it.
const EYES = [
  { center: [6.3, 18.3], rest: [9.6, 18.4], r: 5.2, left: 6.2, slope: -0.07 },
  { center: [25.65, 16], rest: [28.9, 17.1], r: 4.9, left: 6.6, slope: -0.1 },
] as const;

// The pupil is the logo's drawn pupil made whole: a circle of radius r whose
// middle rests on the right wall, so only its left half shows. It sits
// behind the frame (clipped to the opening), so whatever part slides under a
// wall is hidden. It can travel `left` units over to the left wall, a little
// further right under the wall, and up and down along the eye.
const RANGE_RIGHT = 0.5;
const RANGE_Y = 6;
const VIEW_W = 32;
const VIEW_H = 35;

export default function SvgEyes({
  className = "block h-auto w-[128px]",
}: {
  className?: string;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const pupilRefs = useRef<(SVGCircleElement | null)[]>([]);
  const lidRefs = useRef<(SVGGElement | null)[]>([]);
  const offsets = useRef(EYES.map(() => ({ x: 0, y: 0 })));

  useEyeMotion(({ glance: n, rate, blink, dt }) => {
    if (!svgRef.current) return;

    EYES.forEach((eye, i) => {
      const tx =
        n.x * (n.x < 0 ? eye.left : RANGE_RIGHT) + n.y * RANGE_Y * eye.slope;
      const ty = n.y * RANGE_Y;
      const o = offsets.current[i];
      if (!o) return;
      o.x = ease(o.x, tx, rate, dt);
      o.y = ease(o.y, ty, rate, dt);

      pupilRefs.current[i]?.setAttribute(
        "transform",
        `translate(${o.x.toFixed(3)} ${o.y.toFixed(3)})`,
      );
      const s = 1 - 0.92 * blink;
      const [cx, cy] = eye.center;
      lidRefs.current[i]?.setAttribute(
        "transform",
        `translate(${cx} ${cy}) scale(1 ${s.toFixed(3)}) translate(${-cx} ${-cy})`,
      );
    });
  });

  const sides = [
    { outline: leftEye, opening: leftEyeOpening },
    { outline: rightEye, opening: rightEyeOpening },
  ];

  return (
    <svg
      ref={svgRef}
      className={className}
      role="img"
      aria-label="Two hand drawn eyes looking around"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {sides.map((side, i) => (
          <clipPath key={i} id={`eyes-follow-opening-${i}`}>
            <path d={side.opening} />
          </clipPath>
        ))}
      </defs>
      {sides.map((side, i) => (
        <g
          key={i}
          ref={(el) => {
            lidRefs.current[i] = el;
          }}
        >
          <path d={side.outline} fill="currentColor" fillRule="evenodd" />
          <g clipPath={`url(#eyes-follow-opening-${i})`}>
            <circle
              ref={(el) => {
                pupilRefs.current[i] = el;
              }}
              cx={EYES[i]?.rest[0]}
              cy={EYES[i]?.rest[1]}
              r={EYES[i]?.r}
              transform="translate(0 0)"
              fill="currentColor"
            />
          </g>
        </g>
      ))}
    </svg>
  );
}
