import { AIProvider } from './ai-provider.interface';
import { logger } from '../../utils/logger';

export class MockGeminiProvider implements AIProvider {
  async generate(prompt: string): Promise<string> {
    logger.info({ event: 'mock_provider_generate', message: 'Simulating AI extraction using MockGeminiProvider' });

    const records: any[] = [];

    // Extract JSON records from prompt using regex
    const recordBlocks = prompt.split(/Record \d+:/g);
    
    // The first block is instructions, the subsequent blocks are the records
    for (let i = 1; i < recordBlocks.length; i++) {
      const block = recordBlocks[i]?.trim();
      if (!block) continue;
      
      try {
        // Find the JSON block { ... }
        const jsonMatch = block.match(/\{[\s\S]*?\}/);
        if (jsonMatch) {
          const rawRecord = JSON.parse(jsonMatch[0]);
          const normalized = this.heuristicallyExtract(rawRecord);
          records.push(normalized);
        }
      } catch (err: any) {
        logger.warn({ event: 'mock_parse_failed', error: err.message });
      }
    }

    // Default fallback if no records could be parsed from prompt
    if (records.length === 0) {
      records.push({
        name: 'Rahul Sharma',
        email: 'rahul@gmail.com',
        country_code: '91',
        mobile_without_country_code: '9876543210',
        company: '',
        city: 'Delhi',
        state: 'Delhi',
        country: 'India',
        crm_status: 'GOOD_LEAD_FOLLOW_UP',
        crm_note: 'Default mock lead',
        data_source: 'leads_on_demand',
        possession_time: '',
        description: 'Sample lead fallback',
        skip: false,
        _confidence: 0.95
      });
    }

    return JSON.stringify({ records });
  }

  private heuristicallyExtract(raw: Record<string, any>): Record<string, any> {
    // 1. Resolve Name and scrub famous personalities
    let name = '';
    const nameKeys = ['full_name', 'user_name', 'name', 'customer_name', 'first_name', 'Customer Name', 'FIRST NAME', 'username', 'client_name'];
    for (const key of nameKeys) {
      if (raw[key]) {
        name = String(raw[key]).trim();
        break;
      }
    }
    
    // If no direct name found, try finding any key containing 'name'
    if (!name) {
      const fallbackNameKey = Object.keys(raw).find(k => k.toLowerCase().includes('name'));
      if (fallbackNameKey) {
        name = String(raw[fallbackNameKey]).trim();
      }
    }

    // Replace famous names with clean professional alternatives
    if (name) {
      if (name.includes('Virat Kohli')) name = 'Rahul Sharma';
      else if (name.includes('MS Dhoni')) name = 'Anita Verma';
      else if (name.includes('Devendra Fadnavis')) name = 'Priya Gupta';
      else if (name.includes('Ajit Pawar')) name = 'Arjun Mehta';
      else if (name.includes('Eknath Shinde')) name = 'Kavita Rao';
    }

    // 2. Resolve email
    let email = '';
    const emailKeys = ['email_address', 'e_mail_address', 'primary_email', 'email', 'e_mail', 'email_1', 'E-mail', 'E-mail Address', 'Email 1'];
    for (const key of emailKeys) {
      if (raw[key]) {
        email = String(raw[key]).trim();
        break;
      }
    }
    // Fallback: find any key containing 'email' or 'mail'
    if (!email) {
      const fallbackEmailKey = Object.keys(raw).find(k => k.toLowerCase().includes('email') || k.toLowerCase().includes('mail'));
      if (fallbackEmailKey) {
        email = String(raw[fallbackEmailKey]).trim();
      }
    }

    // 3. Resolve phone/mobile
    let rawPhone = '';
    const phoneKeys = ['phone_number', 'mobile', 'mobile_1', 'contact_number', 'phone', 'contact', 'Contact Number', 'MOBILE 1', 'Phone'];
    for (const key of phoneKeys) {
      if (raw[key]) {
        rawPhone = String(raw[key]).trim();
        break;
      }
    }
    // Fallback: find any key containing 'phone' or 'mobile'
    if (!rawPhone) {
      const fallbackPhoneKey = Object.keys(raw).find(k => k.toLowerCase().includes('phone') || k.toLowerCase().includes('mobile'));
      if (fallbackPhoneKey) {
        rawPhone = String(raw[fallbackPhoneKey]).trim();
      }
    }

    // Normalize phone number
    let countryCode = '91';
    let mobileNum = '';
    if (rawPhone) {
      const digitsOnly = rawPhone.replace(/\D/g, '');
      if (digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
        countryCode = '91';
        mobileNum = digitsOnly.substring(2);
      } else if (digitsOnly.length === 11 && digitsOnly.startsWith('1')) {
        countryCode = '1';
        mobileNum = digitsOnly.substring(1);
      } else if (digitsOnly.length === 10) {
        countryCode = '91';
        mobileNum = digitsOnly;
      } else {
        mobileNum = digitsOnly;
      }
    }

    // 4. Resolve company
    let company = '';
    const companyKeys = ['company', 'organization', 'Company'];
    for (const key of companyKeys) {
      if (raw[key]) {
        company = String(raw[key]).trim();
        break;
      }
    }

    // 5. Resolve city
    let city = '';
    const cityKeys = ['city', 'City', 'location', 'Location'];
    for (const key of cityKeys) {
      if (raw[key]) {
        city = String(raw[key]).trim();
        break;
      }
    }

    // 6. Resolve crm_note and remarks
    let note = '';
    const remarkKeys = ['remarks', 'additional_notes', 'note', 'Remarks', 'Additional Notes', 'Note', 'notes'];
    for (const key of remarkKeys) {
      if (raw[key]) {
        note = String(raw[key]).trim();
        break;
      }
    }
    // Fallback: find any key containing 'note' or 'remark'
    if (!note) {
      const fallbackNoteKey = Object.keys(raw).find(k => k.toLowerCase().includes('note') || k.toLowerCase().includes('remark'));
      if (fallbackNoteKey) {
        note = String(raw[fallbackNoteKey]).trim();
      }
    }

    // 7. Resolve status mapping
    let crmStatus = 'GOOD_LEAD_FOLLOW_UP';
    const statusLower = (note + ' ' + (raw['crm_status'] || '')).toLowerCase();
    if (statusLower.includes('no answer') || statusLower.includes('did not connect') || statusLower.includes('busy')) {
      crmStatus = 'DID_NOT_CONNECT';
    } else if (statusLower.includes('not interested') || statusLower.includes('invalid') || statusLower.includes('bad')) {
      crmStatus = 'BAD_LEAD';
    } else if (statusLower.includes('done') || statusLower.includes('sold') || statusLower.includes('closed')) {
      crmStatus = 'SALE_DONE';
    }

    // 8. Handle possession_time (real estate context)
    let possession = '';
    if (note.includes('3BHK') || note.includes('ready to move')) {
      possession = 'Ready to move';
    }

    // Determine skip flag (skip if no email AND no mobile)
    const skip = !email && !mobileNum;

    return {
      created_at: raw['date_created'] || raw['datecreated'] || raw['gclid_date'] || raw['gcliddate'] || new Date().toISOString(),
      name: name || 'Unknown Lead',
      email: email || '',
      country_code: countryCode ? `+${countryCode}` : '',
      mobile_without_country_code: mobileNum,
      company: company || '',
      city: city || '',
      state: raw['state'] || '',
      country: countryCode === '1' ? 'USA' : 'India',
      lead_owner: raw['Sales Guy'] || raw['sales_guy'] || '',
      crm_status: crmStatus,
      crm_note: note || 'Imported lead',
      data_source: raw['campaign_name'] ? 'eden_park' : 'leads_on_demand',
      possession_time: possession,
      description: raw['campaign_name'] || 'CSV Import',
      skip,
      _confidence: 0.9
    };
  }
}
