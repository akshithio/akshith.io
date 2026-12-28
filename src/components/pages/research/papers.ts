/* Every paper on the research page. Each one opens its own page at
   /research/<slug>; `arxiv`, `code`, `data` and `video` are the outside links. */
export type Paper = {
  slug: string;
  title: string;
  /* One or two sentences under the title on the paper's page. */
  summary: string;
  /* Short names as on the CV; `me` marks which one is me. */
  authors: string[];
  me: number;
  /* Full names and where each author was, for the byline. */
  byline: { name: string; affiliation: string }[];
  venue: string;
  published: string;
  arxiv?: string;
  code: string;
  data?: string;
  video?: string;
  bibtex: string;
};

export const papers: Paper[] = [
  {
    slug: "arva",
    title:
      "ARVA: Evaluating Geographic Robustness in Earth-Observation Foundation Models for Agricultural Deployment",
    summary:
      "ARVA is an evaluation protocol designed to measure and remediate geographic robustness in Earth Observation Foundation Models (EOFMs)",
    authors: ["A. Garapati", "R. Ranjan", "D. Saraswat", "D. I. Inouye"],
    me: 0,
    byline: [
      { name: "Akshith Garapati", affiliation: "Purdue University" },
      { name: "Rajiv Ranjan", affiliation: "Plaksha University" },
      { name: "Dharmendra Saraswat", affiliation: "Purdue University" },
      { name: "David I. Inouye", affiliation: "Purdue University" },
    ],
    venue: "KDD 2027 D&B",
    published: "2027",
    arxiv: "https://arxiv.org/abs/2612.35743",
    code: "https://github.com/akshithio/arva",
    data: "https://huggingface.co/datasets/akshithio/arva",
    bibtex: `@inproceedings{garapati2027arva,
  title     = {{ARVA}: Evaluating Geographic Robustness in Earth-Observation Foundation Models for Agricultural Deployment},
  author    = {Garapati, Akshith and Ranjan, Rajiv and Saraswat, Dharmendra and Inouye, David I.},
  booktitle = {Proceedings of the ACM SIGKDD Conference on Knowledge Discovery and Data Mining, Datasets and Benchmarks Track},
  year      = {2027},
  eprint    = {2612.35743},
  archivePrefix = {arXiv}
}`,
  },
  {
    slug: "pre-crawl-prioritization",
    title:
      "Pre-Crawl Prioritization and Seed Classification for Large-Scale Web Archiving",
    summary:
      "Web archives like the Internet Archive are sourced with hundreds of millions of URLs a day but can only fetch and store some of them. We tackle the task of creating a system that tries to rank these URLs before a single request is made, pre-crawl.",
    authors: ["A. Garapati", "S. Alam"],
    me: 0,
    byline: [
      { name: "Akshith Garapati", affiliation: "Purdue University" },
      { name: "Sawood Alam", affiliation: "Internet Archive" },
    ],
    venue: "JCDL 2025",
    published: "December 2025",
    arxiv: "https://arxiv.org/abs/2611.27743",
    code: "https://github.com/internetarchive/wbm_seed_stream",
    video: "https://youtu.be/bhLpQVcHHcE",
    bibtex: `@inproceedings{garapati2025precrawl,
  title     = {Pre-Crawl Prioritization and Seed Classification for Large-Scale Web Archiving},
  author    = {Garapati, Akshith and Alam, Sawood},
  booktitle = {Proceedings of the ACM/IEEE Joint Conference on Digital Libraries (JCDL)},
  pages     = {273--276},
  year      = {2025}
}`,
  },
];
