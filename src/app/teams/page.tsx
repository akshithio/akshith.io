import SectionPage, {
  sectionMetadata,
} from "@/components/pages/sections/SectionPage";

export function generateMetadata() {
  return sectionMetadata("teams");
}

export default function Page() {
  return <SectionPage section="teams" />;
}
