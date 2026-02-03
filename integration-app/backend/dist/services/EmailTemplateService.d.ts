export interface EmailTemplate {
    subject: string;
    body: string;
}
export interface EmailTemplates {
    orientation_invite: EmailTemplate;
}
declare class EmailTemplateService {
    private templateFile;
    constructor();
    private ensureTemplateFile;
    /**
     * Get all email templates
     */
    getTemplates(): EmailTemplates;
    /**
     * Get a specific template
     */
    getTemplate(templateType: keyof EmailTemplates): EmailTemplate | null;
    /**
     * Update a specific template
     */
    updateTemplate(templateType: keyof EmailTemplates, template: EmailTemplate): EmailTemplate;
    /**
     * Render template with variables
     */
    renderTemplate(templateType: keyof EmailTemplates, variables: Record<string, any>): {
        subject: string;
        body: string;
    };
}
declare const _default: EmailTemplateService;
export default _default;
//# sourceMappingURL=EmailTemplateService.d.ts.map