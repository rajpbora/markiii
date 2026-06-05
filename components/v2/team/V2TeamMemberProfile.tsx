import type { V2OrgUser } from "@/lib/v2/types";
import { MOCK_TEAM_ACTIVITY } from "@/lib/v2/mock-fixtures";
import { V2Avatar } from "@/components/v2/shell/V2Avatar";
import { Button } from "@/components/ui/button";
import { formatActivityTs, formatLastActive, initialsFor } from "./format";

export function V2TeamMemberProfile({
  user,
  approverMode = false,
  isSelected = false,
  onSelectApprover,
}: {
  user: V2OrgUser;
  approverMode?: boolean;
  isSelected?: boolean;
  onSelectApprover?: () => void;
}) {
  const activity = MOCK_TEAM_ACTIVITY[user.id] ?? [];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <V2Avatar initials={initialsFor(user.full_name)} size={52} className="text-[15px]" />
        <div>
          <h2 className="text-[18px] font-semibold text-ink">{user.full_name}</h2>
          <p className="text-[13px] text-ink-secondary">{user.role}</p>
          {user.email && <p className="mono-id mt-0.5 text-ink-muted">{user.email}</p>}
        </div>
      </div>

      <div className="grid gap-3 border-t border-hairline pt-4">
        <div>
          <span className="ui-label text-ink-secondary">Last active</span>
          <p className="mono-id mt-0.5 text-ink">{formatLastActive(user.last_active_at)}</p>
        </div>

        {(user.qualification_tags?.length ?? 0) > 0 && (
          <div>
            <span className="ui-label mb-1.5 block text-ink-secondary">Qualification roles</span>
            <div className="flex flex-wrap gap-1.5">
              {user.qualification_tags!.map((tag) => (
                <span
                  key={tag}
                  className="mono-id rounded-sm bg-primary-tint px-2 py-1 text-[11px] text-primary"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {activity.length > 0 && (
        <div className="border-t border-hairline pt-4">
          <h3 className="ui-micro mb-3 text-ink-muted">Recent activity</h3>
          <ul className="flex flex-col gap-2.5">
            {activity.map((item) => (
              <li key={item.ts + item.text} className="flex gap-3">
                <span className="mono-id w-[108px] shrink-0 text-ink-muted">
                  {formatActivityTs(item.ts)}
                </span>
                <span className="text-[13px] text-ink-secondary">{item.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {approverMode && onSelectApprover && (
        <Button
          type="button"
          variant={isSelected ? "secondary" : "primary"}
          className="w-full"
          onClick={onSelectApprover}
        >
          {isSelected ? "Selected as approver" : "Select as approver"}
        </Button>
      )}
    </div>
  );
}
