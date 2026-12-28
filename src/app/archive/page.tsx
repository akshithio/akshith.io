import SectionPage, {
  sectionMetadata,
} from "@/components/pages/sections/SectionPage";

export function generateMetadata() {
  return sectionMetadata("archive");
}

export default function Page() {
  return <SectionPage section="archive" />;
}
