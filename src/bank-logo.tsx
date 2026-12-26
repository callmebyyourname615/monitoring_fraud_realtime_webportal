import { useState } from "react";

const lapnetBankLogos: Record<string, string> = {
  BCEL: "/banks/bcel.webp",
  APB: "/banks/apb.webp",
  LDB: "/banks/ldb.webp",
  LVB: "/banks/lvb.webp",
  JDB: "/banks/jdb.webp",
  STB: "/banks/stb.webp",
  BIC: "/banks/bic.webp",
  ICBC: "/banks/icbc.webp",
  BOC: "/banks/boc.webp",
  VTB: "/banks/vtb.webp",
  IDB: "/banks/idb.webp",
  ACLE: "/banks/acleda.webp",
  ACLEDA: "/banks/acleda.webp",
  MJB: "/banks/mjb.jpg",
  MJBL: "/banks/mjb.jpg",
  SACOM: "/banks/sacom.webp",
  KBANK: "/banks/kbank.webp",
  BFL: "/banks/bfl.webp",
  PSVB: "/banks/psvb.webp",
  PSV: "/banks/psvb.webp",
  MB: "/banks/mb.webp",
  PB: "/banks/pb.webp",
  LCNB: "/banks/lcnb.webp",
  LMM: "/banks/lmm.webp",
  SFT: "/banks/umoney-mb.png",
  UMONEY: "/banks/umoney-mb.png",
  "UMONEY.MB": "/banks/umoney-mb.png",
  "umoney.mb": "/banks/umoney-mb.png",
  LBB: "/banks/lbb.webp",
  VCBLAO: "/banks/vcblao.webp",
  "LOCA.JDB": "/banks/loca-jdb.webp",
  "FINA.LBB": "/banks/fina-lbb.webp",
};

export const liveBanks: Record<string, { name: string; src: string }> = {
  TEST_A: { name: "BCEL", src: "/banks/bcel.webp" },
  TEST_B: { name: "LDB", src: "/banks/ldb.webp" },
  TEST_C: { name: "JDB", src: "/banks/jdb.webp" },
  ...Object.fromEntries(
    Object.entries(lapnetBankLogos).map(([code, src]) => [code, { name: code, src }]),
  ),
};

export default function BankLogo({ bank }: { bank: string }) {
  const [failed, setFailed] = useState(false);
  const info = liveBanks[bank] ?? liveBanks[bank.toUpperCase()];
  return (
    <span className="rt-bank-logo">
      {failed || !info ? (
        <span>{info?.name ?? bank}</span>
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
