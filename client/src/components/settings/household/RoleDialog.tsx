import { useState } from "react"
import { useMemberActions } from "../../../hooks/useMembers"
import type { HouseholdRole, Member } from "../../../types/member.types"
import { ROLE_HINTS, roleOptions } from "../../../utils/roles"
import { Button } from "../../shared/Button"
import { Select } from "../../shared/Field"
import { Modal } from "../../shared/Modal"

function RoleForm({ member, onClose }: { member: Member; onClose: () => void }) {
  const { changeRole } = useMemberActions()
  const [role, setRole] = useState<HouseholdRole>(member.role)
  return (
    <div className="space-y-5">
      <Select label="Role" value={role} onChange={(e) => setRole(e.target.value as HouseholdRole)} options={roleOptions(["owner", "manager", "helper"])} hint={ROLE_HINTS[role]} data-cy="role-select" />
      <Button className="w-full" disabled={role === member.role} loading={changeRole.loading} onClick={() => changeRole.run({ userId: member.userId, role }, { onSuccess: onClose })} data-cy="role-save">
        Save role
      </Button>
    </div>
  )
}

export function RoleDialog({ member, onClose }: { member: Member | null; onClose: () => void }) {
  return (
    <Modal open={member !== null} onClose={onClose} title={member ? `${member.fullName}'s role` : ""} size="sm" data-cy="role-dialog">
      {member && <RoleForm key={member.userId} member={member} onClose={onClose} />}
    </Modal>
  )
}
