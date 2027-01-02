import FormSkeleton from "@/components/Skeletons/common/FormSkeleton";
import TitleHeaderSkeleton from "@/components/Skeletons/common/TitleHeaderSkeleton";

export default function Loading() {
  return (
    <div className="space-y-6">
      <TitleHeaderSkeleton />
      <FormSkeleton fields={1} />
      <FormSkeleton fields={3} />
      <FormSkeleton fields={4} />
    </div>
  );
}
