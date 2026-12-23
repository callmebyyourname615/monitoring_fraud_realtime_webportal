import { useId, useRef, useState } from "react";
import { labelActionTitles, type LabelAction, type LabelRecord } from "./label-data";
import { Button, Dialog, Facts } from "./portal-ui";
export default function LabelDialog({
  kind,
  record,
  scope,
  close,
  preview,
}: {
  kind: LabelAction;
  record?: LabelRecord;
  scope: string;
  close: () => void;
  preview: () => void;
}) {
  const [error, setError] = useState(false),
    reason = useRef<HTMLTextAreaElement>(null),
    id = useId();
  return (
    <Dialog title={labelActionTitles[kind]} close={close}>
      <form
        className="al-action-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (!reason.current?.value.trim()) {
            setError(true);
            reason.current?.focus();
            return;
          }
          preview();
        }}
      >
        <Facts
          items={[
            ["Review record", record?.id ?? "New label proposal"],
            ["Member scope", record?.member ?? scope],
            [
              "Revision",
              record ? String(record.revision + (kind === "correct" ? 1 : 0)) : "Not assigned",
            ],
            ["Current reviewed outcome", record?.current ?? "Not verified"],
          ]}
        />
        {kind === "propose" && !record && (
          <label>
            <span>Member scope</span>
            <select defaultValue={scope === "All permitted members" ? "TEST_A" : scope}>
              {(scope === "All permitted members" ? ["TEST_A", "TEST_B"] : [scope]).map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
        )}
        {["propose", "correct"].includes(kind) ? (
          <>
            <label>
              <span>Proposed disposition</span>
              <select defaultValue="UNKNOWN">
                <option>UNKNOWN</option>
                <option>LEGITIMATE</option>
                <option>FRAUD</option>
              </select>
            </label>
            <label>
              <span>Independent evidence reference</span>
              <input required maxLength={150} placeholder="EVD-DEMO-01" />
            </label>
          </>
        ) : (
          <Facts
            items={[
              [
                "Frozen candidate",
                kind === "verify"
                  ? (record?.candidate ?? "Not supplied")
                  : (record?.current ?? "Not supplied"),
              ],
            ]}
          />
        )}
        <label>
          <span>Review reason</span>
          <textarea
            ref={reason}
            required
            maxLength={1500}
            rows={4}
            aria-invalid={error}
            aria-describedby={error ? id : undefined}
            onChange={() => setError(false)}
          />
        </label>
        {error && (
          <p id={id} role="alert" className="text-block">
            Enter a review reason.
          </p>
        )}
        <label className="lb-confirm">
          <input type="checkbox" required />
          <span>I reviewed the exact revision and member scope.</span>
        </label>

        <div className="al-form-actions">
          <Button onClick={close}>Cancel</Button>
          <Button type="submit" primary>
            {labelActionTitles[kind]}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
