import HomeLayout from "@/components/pages/root/HomeLayout";
import SvgEyes from "./SvgEyes";

export const metadata = {
  title: "1 · Akshith Garapati",
};

export default function Page() {
  return (
    <HomeLayout
      mark={
        <SvgEyes className="h-[19.2px] w-auto translate-y-[2.5px] self-baseline" />
      }
    />
  );
}
