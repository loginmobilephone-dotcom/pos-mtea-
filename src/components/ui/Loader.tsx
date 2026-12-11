interface LoaderProps {
  label?: string;
}

export default function Loader({ label = "Memuat data..." }: LoaderProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-500">
      <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-green-900/15 border-t-green-900" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}