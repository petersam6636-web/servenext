type LoadingBarsProps = {
  label?: string;
};

export default function LoadingBars({
  label = "Loading...",
}: LoadingBarsProps) {
  return (
    <span aria-label={label} className="loading-indicator" role="status">
      <span aria-hidden="true" className="loading-bars">
        <span />
        <span />
        <span />
      </span>
      <span>{label}</span>
    </span>
  );
}
