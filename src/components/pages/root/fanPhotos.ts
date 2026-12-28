import type { FanPhoto } from "@/components/pages/root/PhotoFan";

const COMMONS = "https://upload.wikimedia.org/wikipedia/commons/thumb";

/* Campus, dealt out under "Purdue" from left to right. */
export const PURDUE: FanPhoto[] = [
  {
    src: `${COMMONS}/5/53/Engineering_Fountain_Purdue_University_2016_03.jpg/500px-Engineering_Fountain_Purdue_University_2016_03.jpg`,
    alt: "The Engineering Fountain",
    width: 150,
    height: 108,
    x: -124,
    y: 22,
    rotate: -13,
  },
  {
    src: `${COMMONS}/0/08/Purdue_Bell_Tower_Purdue_University_2016_01.jpg/500px-Purdue_Bell_Tower_Purdue_University_2016_01.jpg`,
    alt: "The Purdue Bell Tower",
    width: 112,
    height: 150,
    x: 0,
    y: 0,
    rotate: -1.5,
  },
  {
    src: `${COMMONS}/6/61/Purdue_Memorial_Union_Purdue_University_2016_01.jpg/500px-Purdue_Memorial_Union_Purdue_University_2016_01.jpg`,
    alt: "The Purdue Memorial Union",
    width: 150,
    height: 108,
    x: 124,
    y: 22,
    rotate: 12,
  },
];
