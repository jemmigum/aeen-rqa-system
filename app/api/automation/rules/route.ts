import { NextResponse } from "next/server";
import { listAutomationRules, updateAutomationRule } from "@/lib/modules/automation/automation-repository";
import type { AutomationChannel, AutomationPriority } from "@/types/automation";

type UpdateRuleBody = {
  id?: string;
  isEnabled?: boolean;
  priority?: AutomationPriority;
  channels?: AutomationChannel[];
};

export async function GET() {
  try {
    const rules = await listAutomationRules();

    return NextResponse.json({
      ok: true,
      rules,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil automation rules.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as UpdateRuleBody;

    if (!body.id) {
      return NextResponse.json(
        {
          ok: false,
          message: "Rule ID wajib diisi.",
        },
        { status: 400 }
      );
    }

    const rule = await updateAutomationRule({
      id: body.id,
      isEnabled: body.isEnabled,
      priority: body.priority,
      channels: body.channels,
    });

    return NextResponse.json({
      ok: true,
      message: "Automation rule berhasil diperbarui.",
      rule,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal memperbarui automation rule.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}