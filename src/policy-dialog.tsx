import { useId } from "react";
import { policyActionLabels, type PolicyAction, type PolicyRecord } from "./policy-data";
import { Button, Dialog, Facts, Icon } from "./portal-ui";

export default function PolicyDialog({
  kind,
  record,
  scope,
  close,
  preview,
}: {
  kind: PolicyAction;
  record?: PolicyRecord;
  scope: string;
  close: () => void;
  preview: () => void;
}) {
  const hint = useId();
  return (
    <Dialog title={`${policyActionLabels[kind]} · Mock`} close={close}>
      {kind === "compare" ? (
        <div className="grid gap-4">
          <Facts
            items={[
              [
                "Baseline",
                record?.member === "TEST_A" ? "P-07 · Approved" : "No in-scope baseline supplied",
              ],
              ["Selected policy", `${record?.id} · ${record?.status}`],
              [
                "Member scope",
                record?.member ?? (scope === "All permitted members" ? "TEST_A" : scope),
              ],
              ["Baseline predicate", "Full executable definition not supplied"],
              [
                "Candidate predicate",
                record?.predicate
                  ? `${record.predicate.feature} ${record.predicate.operator} ${record.predicate.threshold} ${record.predicate.unit}`
                  : "Stored per-request gateway decisions",
              ],
              ["Comparison effect", "Read-only · No gateway changes"],
            ]}
          />
          <Button onClick={close}>Done</Button>
        </div>
      ) : (
        <form
          className="al-action-form"
          onSubmit={(event) => {
            event.preventDefault();
            preview();
          }}
        >
          <div className="al-dialog-context">
            <Icon name="shield" size={19} />
            <div>
              <strong>{record?.id ?? "New policy candidate"}</strong>
              <p>
                {record?.member ?? (scope === "All permitted members" ? "TEST_A" : scope)} · Mock
                preview
              </p>
            </div>
          </div>
          {kind !== "submit" && (
            <>
              {!record && (
                <label>
                  <span>Member scope</span>
                  <select
                    name="member"
                    defaultValue={scope === "All permitted members" ? "TEST_A" : scope}
                  >
                    {(scope === "All permitted members" ? ["TEST_A", "TEST_B"] : [scope]).map(
                      (member) => (
                        <option key={member}>{member}</option>
                      ),
                    )}
                  </select>
                </label>
              )}
              <label>
                <span>Candidate title</span>
                <input
                  required
                  name="title"
                  maxLength={180}
                  defaultValue={record?.status !== "Approved" ? record?.title : ""}
                  placeholder="Describe the candidate policy"
                />
              </label>
              <label>
                <span>Signal feature</span>
                <select name="feature" defaultValue={record?.predicate?.feature ?? "Attempt count"}>
                  <option>Attempt count</option>
                  <option>Amount ratio</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label>
                  <span>Operator</span>
                  <select name="operator" defaultValue={record?.predicate?.operator ?? ">"}>
                    <option>&gt;</option>
                    <option>≥</option>
                    <option>&lt;</option>
                  </select>
                </label>
                <label>
                  <span>Threshold</span>
                  <input
                    name="threshold"
                    type="number"
                    min="0.01"
                    step="any"
                    required
                    defaultValue={record?.predicate?.threshold ?? 5}
                  />
                </label>
              </div>
              <label>
                <span>Window in minutes</span>
                <input
                  name="window"
                  type="number"
                  min="1"
                  max="1440"
                  required
                  defaultValue={record?.predicate?.window ?? 5}
                />
              </label>
              <label>
                <span>Minimum eligible observations</span>
                <input
                  name="minimum"
                  type="number"
                  min="1"
                  step="1"
                  required
                  defaultValue={record?.predicate?.minimum ?? 2}
                />
              </label>
              <label>
                <span>Missing-data behavior</span>
                <select>
                  <option>Hold candidate from evaluation</option>
                  {record?.member === "TEST_A" && <option>Use approved baseline P-07</option>}
                </select>
              </label>
            </>
          )}
          <label>
            <span>{kind === "submit" ? "Review submission reason" : "Revision rationale"} </span>
            <textarea name="reason" required rows={3} maxLength={1500} />
          </label>
          <div className="al-form-actions">
            <Button onClick={close}>Cancel</Button>
            <Button primary type="submit">
              Preview action
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
