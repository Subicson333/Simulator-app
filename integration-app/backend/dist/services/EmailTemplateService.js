"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
class EmailTemplateService {
    constructor() {
        this.templateFile = path.join(__dirname, "../../data/email-templates.json");
        this.ensureTemplateFile();
    }
    ensureTemplateFile() {
        const dir = path.dirname(this.templateFile);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        if (!fs.existsSync(this.templateFile)) {
            const defaultTemplates = {
                orientation_invite: {
                    subject: "Orientation Program Schedule – Welcome to the Team!",
                    body: `<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #0066cc; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; background-color: #f9f9f9; }
    .details { background-color: white; padding: 15px; margin: 15px 0; border-left: 4px solid #0066cc; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
    strong { color: #0066cc; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Welcome to Our Team!</h1>
    </div>
    
    <div class="content">
      <p>Dear <strong>{{candidateName}}</strong>,</p>
      
      <p>We are excited to welcome you to our organization! Your orientation program has been scheduled to help you get started on your journey with us.</p>
      
      <div class="details">
        <h3>📅 Orientation Details</h3>
        <p><strong>Date:</strong> {{orientationDate}}</p>
        <p><strong>Time:</strong> {{orientationTime}}</p>
        <p><strong>Timezone:</strong> {{timezone}}</p>
      </div>
      
      <h3 style="color: #0066cc; margin-top: 25px;">📋 Orientation Schedule</h3>
      
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0; border: 1px solid #ddd;">
        <thead>
          <tr style="background-color: #0066cc; color: white;">
            <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Time</th>
            <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Activity</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="padding: 10px; border: 1px solid #ddd;"><strong>9:30 AM – 10:00 AM</strong></td>
            <td style="padding: 10px; border: 1px solid #ddd;">Check-in & Welcome</td>
          </tr>
          <tr style="background-color: #f9f9f9;">
            <td style="padding: 10px; border: 1px solid #ddd;"><strong>10:00 AM – 10:30 AM</strong></td>
            <td style="padding: 10px; border: 1px solid #ddd;">Company Overview & Culture</td>
          </tr>
          <tr>
            <td style="padding: 10px; border: 1px solid #ddd;"><strong>10:30 AM – 11:15 AM</strong></td>
            <td style="padding: 10px; border: 1px solid #ddd;">HR Policies, Benefits & Payroll</td>
          </tr>
          <tr style="background-color: #f9f9f9;">
            <td style="padding: 10px; border: 1px solid #ddd;"><strong>11:15 AM – 11:30 AM</strong></td>
            <td style="padding: 10px; border: 1px solid #ddd;">Break</td>
          </tr>
          <tr>
            <td style="padding: 10px; border: 1px solid #ddd;"><strong>11:30 AM – 12:30 PM</strong></td>
            <td style="padding: 10px; border: 1px solid #ddd;">Role Expectations & Team Introduction</td>
          </tr>
          <tr style="background-color: #f9f9f9;">
            <td style="padding: 10px; border: 1px solid #ddd;"><strong>12:30 PM – 1:30 PM</strong></td>
            <td style="padding: 10px; border: 1px solid #ddd;">Lunch Break</td>
          </tr>
          <tr>
            <td style="padding: 10px; border: 1px solid #ddd;"><strong>1:30 PM – 2:30 PM</strong></td>
            <td style="padding: 10px; border: 1px solid #ddd;">IT Setup (Email, VPN, Tools, Security)</td>
          </tr>
          <tr style="background-color: #f9f9f9;">
            <td style="padding: 10px; border: 1px solid #ddd;"><strong>2:30 PM – 3:15 PM</strong></td>
            <td style="padding: 10px; border: 1px solid #ddd;">Compliance & Workplace Guidelines</td>
          </tr>
          <tr>
            <td style="padding: 10px; border: 1px solid #ddd;"><strong>3:15 PM – 3:45 PM</strong></td>
            <td style="padding: 10px; border: 1px solid #ddd;">Project Overview & Next Steps</td>
          </tr>
          <tr style="background-color: #f9f9f9;">
            <td style="padding: 10px; border: 1px solid #ddd;"><strong>3:45 PM – 4:00 PM</strong></td>
            <td style="padding: 10px; border: 1px solid #ddd;">Q&A Session</td>
          </tr>
        </tbody>
      </table>
      
      <p><strong>What to Bring:</strong></p>
      <ul>
        <li>Government-issued photo ID</li>
        <li>Completed paperwork (if sent separately)</li>
        <li>Any questions you may have</li>
      </ul>
      
      <p>A calendar invite has been attached to this email for your convenience.</p>
      
      <p>If you have any questions or need to reschedule, please don't hesitate to reach out to your hiring manager.</p>
      
      <p>We look forward to seeing you!</p>
      
      <p>Best regards,<br>
      <strong>HR Team</strong></p>
    </div>
    
    <div class="footer">
      <p>This is an automated message. Please do not reply directly to this email.</p>
    </div>
  </div>
</body>
</html>`
                }
            };
            fs.writeFileSync(this.templateFile, JSON.stringify(defaultTemplates, null, 2));
            console.log("✓ Default email templates created");
        }
    }
    /**
     * Get all email templates
     */
    getTemplates() {
        try {
            const data = fs.readFileSync(this.templateFile, "utf-8");
            return JSON.parse(data);
        }
        catch (error) {
            console.error("Error reading email templates:", error);
            // Return default if file is corrupted
            return {
                orientation_invite: {
                    subject: "Orientation Program Schedule – Welcome to the Team!",
                    body: "Default template"
                }
            };
        }
    }
    /**
     * Get a specific template
     */
    getTemplate(templateType) {
        const templates = this.getTemplates();
        return templates[templateType] || null;
    }
    /**
     * Update a specific template
     */
    updateTemplate(templateType, template) {
        const templates = this.getTemplates();
        templates[templateType] = template;
        fs.writeFileSync(this.templateFile, JSON.stringify(templates, null, 2));
        console.log(`✓ Email template '${templateType}' updated`);
        return template;
    }
    /**
     * Render template with variables
     */
    renderTemplate(templateType, variables) {
        const template = this.getTemplate(templateType);
        if (!template) {
            throw new Error(`Template '${templateType}' not found`);
        }
        let subject = template.subject;
        let body = template.body;
        // Replace all variables in the format {{variableName}}
        Object.keys(variables).forEach((key) => {
            const value = variables[key];
            // Skip if value is undefined or null
            if (value === undefined || value === null) {
                return;
            }
            const regex = new RegExp(`{{${key}}}`, "g");
            subject = subject.replace(regex, String(value));
            body = body.replace(regex, String(value));
        });
        // Add Teams link section if teamsLink is provided
        if (variables.teamsLink) {
            const teamsSection = `
      <div style="background-color: #e3f2fd; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #0078d4;">
        <h3 style="color: #0078d4; margin-top: 0;">📅 Join Teams Meeting</h3>
        <p><strong>Date:</strong> {{orientationDate}}</p>
        <p><strong>Time:</strong> {{orientationTime}} ({{timezone}})</p>
        <p style="margin-top: 15px;">
          <a href="${variables.teamsLink}" 
             style="display: inline-block; padding: 12px 24px; background-color: #0078d4; color: white; text-decoration: none; border-radius: 5px; font-weight: bold;">
            🎥 Join Teams Meeting
          </a>
        </p>
        <p style="font-size: 12px; color: #666; margin-top: 10px;">
          Click the button above or copy this link: <a href="${variables.teamsLink}" style="color: #0078d4;">${variables.teamsLink}</a>
        </p>
      </div>`;
            // Insert Teams section after orientation details
            body = body.replace('</div>\n      \n      <h3 style="color: #0066cc; margin-top: 25px;">📋 Orientation Schedule</h3>', `</div>\n      ${teamsSection}\n      <h3 style="color: #0066cc; margin-top: 25px;">📋 Orientation Schedule</h3>`);
        }
        return { subject, body };
    }
}
exports.default = new EmailTemplateService();
//# sourceMappingURL=EmailTemplateService.js.map