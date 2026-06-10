import { apiFetch } from "../lib/apiClient";
import type { TeamMember } from "../types/team";
import type { StaffPermissions } from "../types/staffPermissions";

export const listTeamMembers = async (): Promise<TeamMember[]> => {
  const { members } = await apiFetch<{ members: TeamMember[] }>("/team");
  return members;
};

export const createTeamMember = async (input: {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  roleTitle: string;
  permissions: StaffPermissions;
}): Promise<TeamMember> => {
  const { member } = await apiFetch<{ member: TeamMember }>("/team", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return member;
};

export const updateTeamMember = async (
  id: string,
  input: Partial<{
    fullName: string;
    email: string;
    roleTitle: string;
    permissions: StaffPermissions;
    isActive: boolean;
    password: string;
  }>,
): Promise<TeamMember> => {
  const { member } = await apiFetch<{ member: TeamMember }>(`/team/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return member;
};

export const deleteTeamMember = async (id: string): Promise<void> => {
  await apiFetch(`/team/${id}`, { method: "DELETE" });
};
