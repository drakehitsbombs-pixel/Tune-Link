export function AudioWave() {
  return (
    <div className="flex items-end gap-1 h-8">
      {[...Array(5)].map((_, i) => (
        <div
          key={i}
          className="wave-bar w-1 bg-primary rounded-full"
          style={{ height: '100%' }}
        />
      ))}
    </div>
  );
}
