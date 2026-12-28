import SectionPage, {
  sectionMetadata,
} from "@/components/pages/sections/SectionPage";

export function generateMetadata() {
  return sectionMetadata("research");
}

export default function Page() {
  return <SectionPage section="research" />;
}
