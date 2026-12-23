import { useId, useState } from "react";
import { Button, Dialog, Icon } from "./portal-ui";
import {
  simulationActionLabels,
  type SimulationAction,
  type SimulationRecord,
} from "./simulation-data";

export default function SimulationDialog({
  kind,
  run,
  scope,
  close,
  preview,
}: {
  kind: SimulationAction;
  run?: SimulationRecord;
  scope: string;
  close: () => void;
  preview: () => void;
}) {
  const [member, setMember] = useState(
    run?.member ?? (scope === "All permitted members" ? "TEST_A" : scope),
  );
  const hint = useId();
  return (
    <Dialog title={`${simulationActionLabels[kind]} · Mock`} close={close}>
      <form
        className="al-action-form"

        onSubmit={(event) => {
          event.preventDefault();
          preview();
        }}
      >
        <div className="al-dialog-context">
          <Icon name="layers" size={19} />
          <div>
            <strong>{run?.id ?? "New comparison preview"}</strong>
          </div>
        </div>
        {kind !== "cancel" && (
          <>
            <label>
              <span>Member scope</span>
              <select
                name="member"
                value={member}
                disabled={!!run}
                onChange={(event) => setMember(event.target.value)}
              >
                {(run
                  ? [run.member]
                  : scope === "All permitted members"
                    ? ["TEST_A", "TEST_B"]
                    : [scope]
                ).map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Candidate revision</span>
              <select name="candidate">
                <option>{member === "TEST_A" ? "P-08 r1" : "P-09 r2"}</option>
              </select>
            </label>
            <label>
              <span>Baseline revision</span>
              <input
                readOnly
                value={member === "TEST_A" ? "P-07 r1" : "No approved in-scope baseline"}
              />
            </label>
            <label>
              <span>Input window · ICT</span>
              <input readOnly value="17 Dec 2026 · 09:15–10:06" />
            </label>
          </>
        )}
        <label>
          <span>Reason</span>
          <textarea required name="reason" maxLength={1500} rows={3} />
        </label>

        <div className="al-form-actions">
          <Button onClick={close}>Cancel</Button>
          <Button primary type="submit">
            Preview action
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
