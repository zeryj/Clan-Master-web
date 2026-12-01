"use client";

import { useState } from "react";
import CwlMemberPopup from "@/containers/CwlMemberPopup";
import type { APIClanMember } from "@/lib/type";

interface CwlMemberManagerProps {
  members: APIClanMember[];
  clanTag?: string;
  onUpdate?: () => void;
}

export default function CwlMemberManager({
  members,
  clanTag,
  onUpdate,
}: CwlMemberManagerProps) {
  const [open, setOpen] = useState(false);
  void members; // Kept in the public props for compatibility with existing callers.


  return (
    <div>
      <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
        Tambah ke CWL
      </button>
      <CwlMemberPopup
        clanTag={clanTag ?? ""}
        open={open}
        onClose={() => setOpen(false)}
        onSuccess={onUpdate}
      />
    </div>
  );
}
