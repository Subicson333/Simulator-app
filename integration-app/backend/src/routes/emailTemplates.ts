import { Router, Request, Response } from "express";
import EmailTemplateService from "../services/EmailTemplateService";

const router = Router();

/**
 * GET /api/email-templates
 * Get all email templates
 */
router.get("/", (req: Request, res: Response) => {
  try {
    const templates = EmailTemplateService.getTemplates();
    res.json({
      success: true,
      templates,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/email-templates/:templateType
 * Get a specific email template
 */
router.get("/:templateType", (req: Request, res: Response) => {
  try {
    const { templateType } = req.params;
    const template = EmailTemplateService.getTemplate(templateType as any);

    if (!template) {
      return res.status(404).json({
        success: false,
        error: `Template '${templateType}' not found`,
      });
    }

    res.json({
      success: true,
      template,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * PUT /api/email-templates/:templateType
 * Update a specific email template
 */
router.put("/:templateType", (req: Request, res: Response) => {
  try {
    const { templateType } = req.params;
    const { subject, body } = req.body;

    // Validate input
    if (!subject || !body) {
      return res.status(400).json({
        success: false,
        error: "Subject and body are required",
      });
    }

    const updatedTemplate = EmailTemplateService.updateTemplate(templateType as any, {
      subject,
      body,
    });

    res.json({
      success: true,
      message: "Template updated successfully",
      template: updatedTemplate,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/email-templates/:templateType/preview
 * Preview a template with sample data
 */
router.post("/:templateType/preview", (req: Request, res: Response) => {
  try {
    const { templateType } = req.params;
    const { variables, template } = req.body;

    // Use provided template for preview, or fetch from storage
    let templateToRender;
    if (template && template.subject && template.body) {
      // Use the template being edited (for real-time preview)
      templateToRender = template;
    } else {
      // Fetch stored template
      templateToRender = EmailTemplateService.getTemplate(templateType as any);
      if (!templateToRender) {
        return res.status(404).json({
          success: false,
          error: `Template '${templateType}' not found`,
        });
      }
    }

    // Default sample variables
    const defaultVariables = {
      candidateName: "John Doe",
      orientationDate: "February 15, 2026",
      orientationTime: "10:00 AM",
      timezone: "America/New_York (Eastern Time)"
    };

    const varsToUse = variables || defaultVariables;

    // Render the template
    let subject = templateToRender.subject;
    let body = templateToRender.body;

    // Replace all variables in the format {{variableName}}
    Object.keys(varsToUse).forEach((key) => {
      const regex = new RegExp(`{{${key}}}`, "g");
      subject = subject.replace(regex, varsToUse[key]);
      body = body.replace(regex, varsToUse[key]);
    });

    res.json({
      success: true,
      rendered: { subject, body },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;
