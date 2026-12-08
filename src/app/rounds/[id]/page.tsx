import { RequireAccess } from "@/components/RequireAccess";
import { RoundView } from "@/features/rounds/RoundView";

export default async function RoundPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <RequireAccess>
      <RoundView roundId={id} />
    </RequireAccess>
  );
}
