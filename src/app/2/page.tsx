import HomeLayout from "@/components/pages/root/HomeLayout";
import Grid from "./grid";

export const metadata = {
  title: "2 · Akshith Garapati",
};

export default function Page() {
  return <HomeLayout piece={<Grid />} />;
}
