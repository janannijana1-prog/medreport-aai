const keys: { label: string; variant: "digit" | "operator" | "action" | "equals"; wide?: boolean }[] = [
  { label: "C", variant: "action" },
  { label: "( )", variant: "action" },
  { label: "%", variant: "action" },
  { label: "÷", variant: "operator" },
  { label: "7", variant: "digit" },
  { label: "8", variant: "digit" },
  { label: "9", variant: "digit" },
  { label: "×", variant: "operator" },
  { label: "4", variant: "digit" },
  { label: "5", variant: "digit" },
  { label: "6", variant: "digit" },
  { label: "−", variant: "operator" },
  { label: "1", variant: "digit" },
  { label: "2", variant: "digit" },
  { label: "3", variant: "digit" },
  { label: "+", variant: "operator" },
  { label: "0", variant: "digit", wide: true },
  { label: ".", variant: "digit" },
  { label: "=", variant: "equals" },
]

const variantClasses = {
  digit: "bg-card text-foreground hover:bg-secondary",
  operator: "bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground",
  action: "bg-muted text-muted-foreground hover:bg-secondary hover:text-secondary-foreground",
  equals: "bg-primary text-primary-foreground hover:opacity-90",
}

export default function CalculatorPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-lg">
        <h1 className="mb-4 text-center text-xl font-semibold tracking-tight">Calculator</h1>

        <div className="mb-6 flex h-24 items-end justify-end rounded-xl bg-muted px-4 py-3 text-4xl font-light tabular-nums text-foreground">
          0
        </div>

        <div className="grid grid-cols-4 gap-3">
          {keys.map((key) => (
            <button
              key={key.label}
              type="button"
              className={`h-16 rounded-xl border border-border text-xl font-medium transition-colors ${
                variantClasses[key.variant]
              } ${key.wide ? "col-span-2" : ""}`}
            >
              {key.label}
            </button>
          ))}
        </div>
      </div>
    </main>
  )
}
