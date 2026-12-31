export function NexusMark({ className }: { readonly className?: string }) {
  return <img src="/nexus-icon.svg" alt="" aria-hidden="true" className={className} />;
}

export function NexusBrand() {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap">
      <NexusMark className="size-6 shrink-0" />
      {/* oxlint-disable-next-line t3code/no-untranslated-copy -- product wordmark */}
      <span className="text-sm leading-none font-semibold tracking-[-0.045em]">NexusCode</span>
    </span>
  );
}
