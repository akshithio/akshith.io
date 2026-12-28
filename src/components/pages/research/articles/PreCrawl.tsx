import { Figure, H2, P, Ref } from "@/components/pages/research/PaperLayout";
import {
  PipelineFigure,
  ResultsFigure,
  RuleFigure,
} from "@/components/pages/research/articles/PreCrawlFigures";

export const preCrawlReferences = [
  <>
    Chapekis, A. et al. When Online Content Disappears. Pew Research Center,
    2024.
  </>,
  <>
    Page, L. et al. The PageRank Citation Ranking: Bringing Order to the Web.
    Stanford University, 1999.
  </>,
  <>
    Pezzuti, F., MacAvaney, S. and Tonellotto, N. Neural Prioritisation for Web
    Crawling. ICTIR 2025.
  </>,
  <>
    Alam, S. et al. IndexNow Protocol Documentation. IndexNow, 2024.
    indexnow.org.
  </>,
  <>
    Mohr, G. et al. Introduction to Heritrix, an Archival Quality Web Crawler.
    IWAW 2004.
  </>,
  <>
    Ke, G. et al. LightGBM: A Highly Efficient Gradient Boosting Decision Tree.
    NeurIPS 2017.
  </>,
  <>
    Roberts, H. et al. Media Cloud: Massive Open Source Collection of Global
    News on the Open Web. ICWSM 2021.
  </>,
];

export default function PreCrawl() {
  return (
    <>
      <P>
        Web pages disappear and change all the time <Ref n={1} />, yet a web
        archive can only record these changes if its crawler reaches the changed
        website in time. Since archives also store each page the moment it
        requests it, it has to decide which pages matter before it has seen any
        of them.
      </P>
      <P>
        All of the existing crawl ranking algorithms such as PageRank{" "}
        <Ref n={2} /> need more information than web archives have available
        such as either the links between pages, or even the text of the page{" "}
        <Ref n={3} />.
      </P>
      <P>
        We built a system that ranks pages from the URL itself and an iterative
        memory of how its domain has behaved.
      </P>

      <H2>The pipeline</H2>
      <P>
        We take an input of ~25 million URLs per day based on links that
        publishers report as recently changed through IndexNow <Ref n={4} />,
        which is an open protocol for announcing new and updated pages. We
        output the same list back sorted in priority order in a file that a
        crawler such as Heritrix <Ref n={5} /> can read. The added benefit of
        this design is that no changes need to be made to the crawler.
      </P>
      <Figure
        caption={
          <>
            Every URL is scored twice, before and after its domain&apos;s
            reputation is updated.
          </>
        }
      >
        <PipelineFigure />
      </Figure>
      <P>
        We maintain a domain store that tracks reputation on a domain-level for
        every domain and updates it a little after each batch, so a domain earns
        or loses trust over time. The system also visits up to 6,500 pages per
        batch (decided mostly by computational limits), at most one per domain,
        to learn what a URL cannot show, such as how often the content changes.
      </P>

      <H2>Feature Extraction</H2>
      <P>
        We turn each URL into 42 features, such as its length, its wording and
        the ending of its domain, and train LightGBM <Ref n={6} /> to combine
        them into one priority score.
      </P>
      <P>
        Since no labeled data exists for millions of URLs and how much they
        deserve to be archived, the model learns from a rule score, which adds
        up fixed weights for the signals in a URL. In practice, we observed that
        dated paths with a readable slug earned more points because it looked
        closer to an article, while the word login in the URL could cost points
        because it looked like phishing.
      </P>
      <Figure
        width="text"
        caption={
          <>
            The rule score for a URL you can edit, without domain lists or
            domain reputation.
          </>
        }
      >
        <RuleFigure />
      </Figure>

      <H2>Results on 25 million URLs</H2>
      <P>
        We compare our system with ranking by the rule score alone on about 25
        million IndexNow URLs and 500,000 curated news URLs <Ref n={7} />, all
        collected on June 18, 2025. The model was trained on URLs from an
        earlier period, so the training and test data do not overlap in time.
      </P>
      <Figure
        caption={
          <>
            Score lift above zero means curated news links rank above the rest
            of the stream.
          </>
        }
      >
        <ResultsFigure />
      </Figure>
      <P>
        Our system ranks curated news well above ordinary URLs, a lift of
        +254.75%, while the rule score alone ranks it below them, with a rank
        lift of −59.77%, so a crawler using our system reaches the news early.
        Our system also flags 76% fewer URLs as spam, which leaves more of the
        stream eligible for the archive.
      </P>
      <P>
        An archive can therefore make a useful choice about millions of pages
        before requesting any of them.
      </P>

      <H2>Acknowledgments</H2>
      <P>
        The code is open source. This work was done during Google Summer of Code
        2025 at the Internet Archive, with guidance from Will Howes.
      </P>
    </>
  );
}
