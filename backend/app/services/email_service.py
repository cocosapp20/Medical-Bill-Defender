"""
Email Service - Notification Delivery

Sends transactional emails to users:
- Analysis complete notifications
- Case updates
- Payment receipts
- Account notifications
"""

import logging
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional, List

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


def send_email(
    to_email: str,
    subject: str,
    body: str,
    html_body: Optional[str] = None,
    cc: Optional[List[str]] = None,
    bcc: Optional[List[str]] = None,
) -> bool:
    """
    Send an email using SMTP.

    Args:
        to_email: Recipient email address
        subject: Email subject
        body: Plain text body
        html_body: Optional HTML body
        cc: Optional CC recipients
        bcc: Optional BCC recipients

    Returns:
        True if sent successfully, False otherwise
    """
    # Check if email is configured
    if not settings.smtp_host or not settings.smtp_user:
        logger.warning("Email not configured - skipping send")
        return False

    try:
        # Create message
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.email_from
        msg["To"] = to_email

        if cc:
            msg["Cc"] = ", ".join(cc)

        # Attach plain text
        msg.attach(MIMEText(body, "plain"))

        # Attach HTML if provided
        if html_body:
            msg.attach(MIMEText(html_body, "html"))

        # Connect and send
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as server:
            server.starttls()
            server.login(settings.smtp_user, settings.smtp_password)

            recipients = [to_email]
            if cc:
                recipients.extend(cc)
            if bcc:
                recipients.extend(bcc)

            server.sendmail(settings.email_from, recipients, msg.as_string())

        logger.info(f"Email sent to {to_email}: {subject}")
        return True

    except Exception as e:
        logger.error(f"Failed to send email to {to_email}: {e}")
        return False


def send_analysis_complete_email(
    to_email: str,
    user_name: str,
    bill_id: str,
    estimated_savings: float,
    primary_strategy: str,
) -> bool:
    """Send notification that bill analysis is complete."""
    subject = "Your Medical Bill Analysis is Ready!"

    body = f"""
Hi {user_name},

Great news! Your medical bill analysis is complete.

Summary:
- Recommended Strategy: {primary_strategy.replace('_', ' ').title()}
- Estimated Savings: ${estimated_savings:,.2f}

Log in to your Medical Bill Defender account to see the full analysis,
including dispute letters and negotiation scripts.

[View Your Analysis]
https://app.medicalbilldefender.com/bills/{bill_id}

Questions? Reply to this email and our team will help.

Best,
The Medical Bill Defender Team
"""

    html_body = f"""
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background: #2563eb; color: white; padding: 20px; text-align: center; }}
        .content {{ padding: 20px; }}
        .stats {{ background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 15px 0; }}
        .stat {{ display: inline-block; width: 45%; text-align: center; }}
        .stat-value {{ font-size: 24px; font-weight: bold; color: #2563eb; }}
        .btn {{ display: inline-block; background: #2563eb; color: white; padding: 12px 24px;
               text-decoration: none; border-radius: 6px; margin: 20px 0; }}
        .footer {{ font-size: 12px; color: #666; margin-top: 30px; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Analysis Complete!</h1>
        </div>
        <div class="content">
            <p>Hi {user_name},</p>
            <p>Great news! Your medical bill analysis is complete.</p>

            <div class="stats">
                <div class="stat">
                    <div class="stat-value">${estimated_savings:,.2f}</div>
                    <div>Estimated Savings</div>
                </div>
                <div class="stat">
                    <div class="stat-value">{primary_strategy.replace('_', ' ').title()}</div>
                    <div>Recommended Strategy</div>
                </div>
            </div>

            <p>We've identified potential issues and generated dispute letters tailored to your situation.</p>

            <a href="https://app.medicalbilldefender.com/bills/{bill_id}" class="btn">
                View Your Analysis
            </a>

            <p>Questions? Reply to this email and our team will help.</p>

            <p>Best,<br>The Medical Bill Defender Team</p>
        </div>
        <div class="footer">
            <p>You're receiving this because you uploaded a bill for analysis.</p>
            <p>Medical Bill Defender | <a href="#">Unsubscribe</a></p>
        </div>
    </div>
</body>
</html>
"""

    return send_email(to_email, subject, body, html_body)


def send_case_update_email(
    to_email: str,
    user_name: str,
    bill_id: str,
    update_type: str,
    message: str,
) -> bool:
    """Send notification about a case update."""
    subject = f"Update on Your Medical Bill Case: {update_type.replace('_', ' ').title()}"

    body = f"""
Hi {user_name},

There's an update on your medical bill case.

{message}

Log in to view the full details:
https://app.medicalbilldefender.com/bills/{bill_id}

Best,
The Medical Bill Defender Team
"""

    return send_email(to_email, subject, body)


def send_payment_receipt_email(
    to_email: str,
    user_name: str,
    amount: float,
    transaction_type: str,
    transaction_id: str,
) -> bool:
    """Send payment receipt."""
    subject = f"Payment Receipt - ${amount:,.2f}"

    body = f"""
Hi {user_name},

Thank you for your payment.

Receipt:
- Amount: ${amount:,.2f}
- Type: {transaction_type.replace('_', ' ').title()}
- Transaction ID: {transaction_id}

This receipt is for your records.

Best,
The Medical Bill Defender Team
"""

    return send_email(to_email, subject, body)
