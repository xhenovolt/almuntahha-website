import sql from '@/lib/db';
import { mockOrgInfo } from '@/lib/mockData';

export async function GET() {
  try {
    const settings = await sql`
      SELECT key, value, type
      FROM settings
      WHERE deleted_at IS NULL
      AND key IN ('org_name_en', 'org_name_ar', 'org_description_en', 'org_description_ar', 
                   'phone', 'email', 'address_en', 'address_ar', 'whatsapp_number',
                   'facebook_url', 'instagram_url', 'youtube_url', 'twitter_url',
                   'bank_account_en', 'bank_account_ar', 'paypal_email', 'stripe_public_key')
    `;

    // Convert array to object for easier access
    const orgInfo = {};
    settings.forEach(setting => {
      orgInfo[setting.key] = setting.value;
    });

    return Response.json(orgInfo);
  } catch (error) {
    console.error('API Error fetching org-info from database:', error.message);
    console.log('Using fallback mock data for org-info');
    
    // Return fallback mock data
    return Response.json(mockOrgInfo);
  }
}
