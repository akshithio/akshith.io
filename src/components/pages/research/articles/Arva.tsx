import {
  Equation,
  Figure,
  H2,
  List,
  M,
  P,
  Ref,
} from "@/components/pages/research/PaperLayout";
import {
  AllocationFigure,
  HoldoutFigure,
  RegionsFigure,
  SplitFigure,
} from "@/components/pages/research/articles/ArvaFigures";

export const arvaReferences = [
  <>
    Tseng, G. et al. Lightweight, Pre-trained Transformers for Remote Sensing
    Timeseries (Presto). 2023.
  </>,
  <>
    Tseng, G. et al. Galileo: Learning Global and Local Features in Pretrained
    Remote Sensing Models. 2025.
  </>,
  <>
    Herzog, H. et al. OlmoEarth: Stable Latent Image Modeling for Multimodal
    Earth Observation. CVPR 2026.
  </>,
  <>
    Feng, Z. et al. TESSERA: Temporal Embeddings of Surface Spectra for Earth
    Representation and Analysis. CVPR 2026.
  </>,
  <>
    Koh, P. W. et al. WILDS: A Benchmark of in-the-Wild Distribution Shifts.
    ICML 2021.
  </>,
  <>
    Gulrajani, I. and Lopez-Paz, D. In Search of Lost Domain Generalization.
    ICLR 2021.
  </>,
  <>
    Rolf, E. et al. A Generalizable and Accessible Approach to Machine Learning
    with Global Satellite Imagery (MOSAIKS). Nature Communications 2021.
  </>,
];

export default function Arva() {
  return (
    <>
      <P>
        Earth-observation foundation models (EOFMs) are machine learning models
        that learn from enormous amounts of satellite imagery without any labels
        turning each patch of land into an embedding.
      </P>
      <P>
        With satellites photographing the whole planet every few days,
        Europe&apos;s Copernicus program alone adds more than 22 terabytes of
        data a day, making it extremely hard to analyze satellite data without
        the use of EOFMs.
      </P>
      <P>
        Moreover because of the number of use cases these models present from
        climate modelling to disaster recovery, the market for Earth-observation
        data and services is projected to grow to more than $8 billion annually
        by 2033. Today, NASA and the ESA have each built EOFMs working with IBM,
        while the FAO makes its maps from Google’s AlphaEarth embeddings that
        anyone can download via Google Cloud.
      </P>
      <P>
        This has prompted a lot of work in developing new EOFMs with a 2026
        audit covering 152 different model papers, all built on very different
        evaluation protocols creating reproducibility concerns.
      </P>
      <H2>EOFMs in Agriculture</H2>
      <P>
        Agriculture has some of the most mature benchmarks for testing these
        models, and is also one of the fields where EOFMs are most widely used
        in practice. It is also one of the hardest to get right in practice,
        because crops, growing seasons and farming practices are changing from
        one region to the next.
      </P>
      <P>
        However, the labels you need for benchmarks are expensive to collect,
        since this might mean visiting a field in-person to record what grows
        there, meaning that downstream probes like a crop classifier are often
        trained only where labels already exist, such as France, and then used
        where they don&apos;t, such as Kenya. The usual way to check whether
        this works is to measure how much the score drops in a region the model
        never saw. However, that drop doesn&apos;t tell you what to do about it.
      </P>
      <P>
        ARVA is designed explicitly to answer these questions by considering how
        much do a few local labels help, which regions are still failing, and
        whether the EOFM even beats raw satellite data in the first place.
      </P>

      <H2>The protocol</H2>
      <P
        note={
          <>
            Every EOFM is run once so that all comparisons reuse the cached
            embeddings and only retrain the probe.
          </>
        }
      >
        ARVA freezes each model and trains a class-balanced logistic probe on
        its embeddings, using ERM as the baseline <Ref n={6} />. For each
        benchmark, one region is held out as the target and the rest form the
        source. The target is split into a label pool and a test set that is
        never trained on, so every probe below is scored on exactly the same
        target examples.
      </P>
      <Figure caption={<>Each region takes a turn as the held-out target.</>}>
        <HoldoutFigure />
      </Figure>
      <P>
        The core comparison holds the number of training labels fixed and only
        changes where they come from. For a budget <M tex="B" /> and a target
        share <M tex="f" />, the probe is trained on
      </P>
      <Equation tex="M\left(S_{B-k}\,\cup\,T_{k}\right), \qquad k = \lfloor fB + 0.5 \rfloor," />
      <P>
        where <M tex="S" /> is the source pool and <M tex="T" /> the target
        pool. Moving from <M tex="f = 0" /> to <M tex="f = 1" /> traces how much
        a local label is worth compared to a source label, without ever adding
        training data.
      </P>
      <List
        items={[
          <>
            Five frozen EOFMs: Presto <Ref n={1} />, OlmoEarth <Ref n={3} />,
            Galileo <Ref n={2} />, TESSERA <Ref n={4} /> and AgriFM.
          </>,
          <>
            Four agricultural benchmarks covering global, cross-country and
            within-country transfer: CropHarvest, EuroCropsML, BreizhCrops and
            PASTIS-R. A fifth, SustainBench-Kenya, repeats the whole protocol on
            smallholder fields in three Kenyan counties.
          </>,
          <>
            Four ways of drawing the split, from stratified random to named
            geographic holdouts.
          </>,
          <>
            A raw-input control that runs the same probe on the original
            satellite bands.
          </>,
        ]}
      />

      <H2>A few local labels go a long way</H2>
      <P>
        Swapping 25% of the source labels for target labels improves every one
        of the 20 model-benchmark settings, by 1.6 to 14.8 points and we show
        that every nonzero share helps.
      </P>
      <Figure
        caption={
          <>
            Average gain in points as target labels replace source labels, with
            the range across models shaded.
          </>
        }
      >
        <AllocationFigure />
      </Figure>
      <P
        note={
          <>
            Pearson <M tex="r = .64" /> between the drop and the 25% gain across
            the 20 settings.
          </>
        }
      >
        The size of the usual in-region to new-region drop does predict this
        gain, but loosely. For example, Galileo shows nearly the same drop on
        CropHarvest and PASTIS-R but gains more than twice as much from local
        labels on the first which means that the drop alone can&apos;t tell you
        whether labeling is worth it.
      </P>

      <H2>Averages hide the worst regions</H2>
      <P>
        While benchmark means look normal, single regions can just fail
        outright. On EuroCropsML, while Portugal scores near zero for every
        model, using its own labels raise scores to be on par with the other
        countries.
      </P>
      <Figure
        caption={
          <>
            Score in each held-out region from source labels and from its own
            labels, averaged over models.
          </>
        }
      >
        <RegionsFigure />
      </Figure>

      <H2>Splitting Choices</H2>
      <P>
        Changing only how the held-out population is drawn moves Presto on
        PASTIS-R by 21.4 points and changes which model ranks first on three of
        the four benchmarks. A score labeled OOD isn’t reproducible unless the
        target region is named.
      </P>
      <Figure caption={<>Model scores under each split, best in bold.</>}>
        <SplitFigure />
      </Figure>

      <H2>Frozen features versus raw inputs</H2>
      <P>
        Under the same probe, the best learned representation beats using raw
        satellite data on every benchmark. However, when we compared each model
        with the raw data on the four main benchmarks, the raw data scored
        higher in five of the 16 comparisons. Picking a foundation model without
        checking it against raw inputs can leave you worse off than not using an
        EOFM at all.
      </P>

      <H2>What to report</H2>
      <P>
        Our recommendations for what an EOFM must report, based on our findings
        include:
      </P>
      <List
        items={[
          <>A geographic holdout that matches where the model will be used.</>,
          <>
            A target-only reference and a fixed-budget allocation curve next to
            the usual drop.
          </>,
          <>Every target region, the worst one, and a raw-input control.</>,
          <>
            Calibration and target classes that the probe never saw in training.
          </>,
        ]}
      />
      <P>
        We’ve released our splits, cached embeddings and evaluation harness so
        that new models can be added without re-running the old ones.
      </P>
    </>
  );
}
