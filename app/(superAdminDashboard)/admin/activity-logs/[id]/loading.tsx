import SkeletonBase from "@/components/Skeletons/common/SkeletonBase";

export default function Loading() {
  return (
    <div className="space-y-5">
      <SkeletonBase className="h-9 w-48" />
      <SkeletonBase className="h-28 w-full rounded-xl" />
      <SkeletonBase className="h-48 w-full rounded-xl" />
      <SkeletonBase className="h-72 w-full rounded-xl" />
    </div>
  );
}
