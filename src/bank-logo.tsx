import { useState } from "react";
export const liveBanks: Record<string, { name: string; src: string }> = {
  TEST_A: { name: "BCEL", src: "/banks/bcel.png" },
  TEST_B: { name: "LDB", src: "/banks/ldb.png" },
  TEST_C: { name: "JDB", src: "/banks/jdb.png" },
};
export default function BankLogo({ bank }: { bank: string }) {
  const [failed, setFailed] = useState(false);
  const info = liveBanks[bank];
  return (
    <span className="rt-bank-logo">
      {failed || !info ? (
        <span>{info?.name ?? "?"}</span>
      ) : (
        <img
          src={info.src}
          alt={info.name}
          width={48}
          height={40}
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}
