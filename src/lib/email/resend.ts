export interface SendReportEmailInput {
  toEmail: string;
  reportTitle: string;
  reportUrl: string;
  monthlyBaselineUsd: number | null;
  monthlySavingsUsd: number | null;
  wantsMeterlineCall: boolean;
  wantsPriceDropAlerts: boolean;
}

export type ReportEmailDeliveryResult =
  | { status: "sent"; id: string }
  | { status: "not_configured" }
  | { status: "failed"; reason: string };

function formatUsdSimple(value: number | null): string {
  if (value === null) return "Partial / Pricing unavailable";
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function sendSharedReportEmail(
  input: SendReportEmailInput
): Promise<ReportEmailDeliveryResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { status: "not_configured" };
  }

  const fromAddress =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "TokenWise Reports <onboarding@resend.dev>";

  const baselineLabel = formatUsdSimple(input.monthlyBaselineUsd);
  const savingsLabel = formatUsdSimple(input.monthlySavingsUsd);

  const followUpLine = input.wantsMeterlineCall
    ? "You also requested a Meterline committed-capacity walkthrough for high-savings workloads."
    : input.wantsPriceDropAlerts
      ? "You are subscribed to provider price-drop notifications for your stack."
      : "Your report is saved with read-only public sharing enabled.";

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;color:#0f172a;">
      <h2 style="color:#0f766e;margin-bottom:8px;">Your TokenWise Cost Report is Ready</h2>
      <p style="font-size:14px;line-height:1.6;">
        <strong>${input.reportTitle}</strong><br/>
        Estimated current monthly spend: <strong>${baselineLabel}</strong><br/>
        Estimated monthly optimization opportunity: <strong>${savingsLabel}</strong>
      </p>
      <p style="font-size:14px;line-height:1.6;">${followUpLine}</p>
      <p style="margin:24px 0;">
        <a href="${input.reportUrl}" style="background:#0f766e;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
          Open Shareable Cost Report
        </a>
      </p>
      <p style="font-size:12px;color:#64748b;">
        Or paste this URL into your browser: ${input.reportUrl}
      </p>
    </div>
  `.trim();

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [input.toEmail],
        subject: `TokenWise Cost Report: ${input.reportTitle}`,
        html,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      return {
        status: "failed",
        reason: `Resend responded with status ${response.status}: ${text.slice(0, 120)}`,
      };
    }

    const json = (await response.json()) as { id?: string };
    return { status: "sent", id: json.id ?? "queued" };
  } catch (error) {
    return {
      status: "failed",
      reason:
        error instanceof Error
          ? error.message
          : "Network error delivering email.",
    };
  }
}
