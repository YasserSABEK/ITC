const Url = 'https://iozwrcoztnkgblvitebz.supabase.co/rest/v1/';
const serviceRoleKey = 'your-supabase-service-role-key';

async function run() {
  try {
    const response = await fetch(Url, {
      headers: {
        'apikey': serviceRoleKey,
        'Authorization': `Bearer ${serviceRoleKey}`
      }
    });
    if (!response.ok) {
      console.log(`Failed to fetch schema: ${response.status} ${response.statusText}`);
      const text = await response.text();
      console.log('Response body:', text);
      return;
    }
    const data = await response.json();
    if (data.paths) {
      console.log('Exposed endpoints/tables:');
      const paths = Object.keys(data.paths);
      console.log(paths);
    } else {
      console.log('No paths found in OpenAPI schema.');
    }
  } catch (error) {
    console.error('Error fetching schema:', error);
  }
}

run();
