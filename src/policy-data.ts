export type PolicyRecord = {
  id: string; title: string; status: "Approved" | "Draft" | "Under review";
  revision: number; owner: string; reviewer: string; member: string; updatedAt: string;
  summary: string; rules: string[]; rationale: string; approval: string;
  predicate?: { feature: string; operator: string; threshold: number; unit: string; window: number; minimum: number; logic: string };
  history: { at: string; title: string; actor: string; text: string }[];
};
export const policies: PolicyRecord[] = [
  { id:"P-07",title:"Stored gateway baseline",status:"Approved",revision:1,owner:"AN-01",reviewer:"SUP-02",member:"TEST_A",updatedAt:"2026-12-17T09:00:00",
    summary:"The immutable demo baseline referenced by the stored gateway requests. Historical actions remain unchanged when a candidate policy is reviewed.",
    rules:["R003"],rationale:"Preserve the original decision record as the baseline for a separate stored comparison.",approval:"APV-P07-DEMO",
    history:[{at:"2026-12-16T14:00:00",title:"Baseline snapshot prepared",actor:"AN-01",text:"The demo baseline and its provenance were recorded for the fixed fixture."},{at:"2026-12-17T09:00:00",title:"Independent baseline review recorded",actor:"SUP-02",text:"Illustrative approval completed before the recorded requests. No production configuration is represented."}],
  },
  { id:"P-08",title:"Attempt-frequency candidate",status:"Draft",revision:1,owner:"AN-01",reviewer:"Unassigned",member:"TEST_A",updatedAt:"2026-12-17T10:05:00",
    summary:"A bounded candidate for reviewing attempt frequency. Its predicate is illustrative and has not changed any stored gateway decision.",rules:["R002","R014"],rationale:"Review a count-based signal with explicit history requirements and missing-data handling before independent approval.",approval:"",
    predicate:{feature:"Attempt count",operator:">",threshold:5,unit:"attempts",window:5,minimum:2,logic:"All"},
    history:[{at:"2026-12-17T09:30:00",title:"Candidate draft prepared",actor:"AN-01",text:"An illustrative count predicate was prepared for the TEST_A comparison fixture."},{at:"2026-12-17T10:05:00",title:"Review rationale recorded",actor:"AN-01",text:"The draft records its history requirement and a fallback to the approved baseline. No submission has been made."}],
  },
  { id:"P-09",title:"Amount-context candidate",status:"Under review",revision:2,owner:"AN-01",reviewer:"SUP-02",member:"TEST_B",updatedAt:"2026-12-17T10:10:00",
    summary:"A separate fictional candidate demonstrates independent review of an amount-context predicate. It is not part of the existing P-07/P-08 simulation fixture.",rules:["R003","R005"],rationale:"Require adequate eligible history before considering an amount-ratio signal. An unreviewed draft cannot authorize enforcement.",approval:"Review pending",
    predicate:{feature:"Amount ratio",operator:"≥",threshold:8,unit:"×",window:15,minimum:20,logic:"All"},
    history:[{at:"2026-12-16T13:00:00",title:"Candidate revision prepared",actor:"AN-01",text:"The sample revision documents its TEST_B scope and an eligible-history requirement."},{at:"2026-12-17T10:10:00",title:"Independent review requested",actor:"AN-01",text:"Sam Upton is the illustrative independent reviewer. Approval has not been recorded."}],
  },
];
export const initialPolicyFilters = { tab:"Policies", status:"All states", readiness:"All readiness", sort:"updated" };
export type PolicyFilters = typeof initialPolicyFilters;
export type PolicyAction = "draft" | "revise" | "submit" | "compare";
export const policyActionLabels: Record<PolicyAction,string> = { draft:"Preview new draft",revise:"Revise candidate",submit:"Submit for independent review",compare:"Compare with baseline" };
export const scopedPolicies = (scope: string) => policies.filter(policy=>scope === "All permitted members" || policy.member === scope);
export const policyTone = (status: string) => status === "Approved" ? "success" : status === "Under review" ? "warning" : "primary";
