// Deployment must retain verify_jwt=true. No signed URL or public object access.
import {createPilotHandler} from './core.mjs';
Deno.serve(createPilotHandler({
  base: Deno.env.get('SUPABASE_URL') || '',
  anonKey: Deno.env.get('SUPABASE_ANON_KEY') || '',
  serviceKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '',
}));
