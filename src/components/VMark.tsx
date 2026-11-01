import { STATUS_CLASS, STATUS_LABEL } from "@/content/status";
import type { Status } from "@/content/types";

export function VMark({ status, label }: { status: Status; label?: string }) {
  return (
    <span className={`vmark ${STATUS_CLASS[status]}`}>
      <span className="vmark__dot" aria-hidden="true" />
      {label ?? STATUS_LABEL[status]}
    </span>
  );
}
