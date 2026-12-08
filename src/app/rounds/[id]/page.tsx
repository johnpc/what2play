import { RequireAuth } from "@/components/RequireAuth";
import { RoundView } from "@/features/rounds/RoundView";

export default async function RoundPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <RequireAuth>
      <RoundView roundId={id} />
    </RequireAuth>
  );
}
