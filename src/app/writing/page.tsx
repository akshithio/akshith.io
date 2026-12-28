import SectionPage, {
  sectionMetadata,
} from "@/components/pages/sections/SectionPage";

export function generateMetadata() {
  return sectionMetadata("writing");
}

export default function Page() {
  return <SectionPage section="writing" />;
}
