import SectionPage, {
  sectionMetadata,
} from "@/components/pages/sections/SectionPage";

export function generateMetadata() {
  return sectionMetadata("products");
}

export default function Page() {
  return <SectionPage section="products" />;
}
