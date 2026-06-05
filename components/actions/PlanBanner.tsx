export function PlanBanner() {
  return (
    <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-2 text-sm">
      <span className="text-gray-600">
        You&apos;re on the Explore plan — tracking 10 prompts with ChatGPT only
      </span>
      <button
        type="button"
        onClick={(e) => e.preventDefault()}
        className="font-medium text-blue-600 hover:underline"
      >
        See plans
      </button>
    </div>
  );
}
