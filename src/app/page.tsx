import {Button} from "@/components/ui/Button";

export default function Home() {
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Button>ورود</Button>

        <Button variant="secondary">Secondary</Button>

        <Button variant="outline">Outline</Button>

        <Button variant="ghost">Ghost</Button>

        <Button variant="danger">حذف</Button>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <Button size="sm">Small</Button>

        <Button size="md">Medium</Button>

        <Button size="lg">Large</Button>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <Button loading>ورود</Button>

        <Button disabled>غیرفعال</Button>
      </div>
    </>
  );
}
