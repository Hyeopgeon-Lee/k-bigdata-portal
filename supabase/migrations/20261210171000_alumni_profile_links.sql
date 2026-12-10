-- Additive only: preserve existing data and keep direct table permissions unchanged.
alter table public.alumni_profiles
 add column linkedin_url text,
 add column github_url text,
 add column tech_blog_url text,
 add column profile_links_visible boolean not null default false,
 add constraint alumni_linkedin_url_valid check (linkedin_url is null or (length(linkedin_url) <= 500 and linkedin_url like 'https://%')),
 add constraint alumni_github_url_valid check (github_url is null or (length(github_url) <= 500 and github_url like 'https://%')),
 add constraint alumni_tech_blog_url_valid check (tech_blog_url is null or (length(tech_blog_url) <= 500 and tech_blog_url like 'https://%'));

-- Existing admin-only RPC: return consent status and count, never private URLs.
create or replace function public.admin_alumni_directory(p_search text default '',p_year text default '',p_visibility text default '',p_consent text default '',p_employment text default '',p_page integer default 1,p_size integer default 25)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare r jsonb; n integer:=least(greatest(coalesce(p_size,25),1),100); o bigint:=greatest(coalesce(p_page,1)-1,0)::bigint*n;
begin
 if not public.portal_super_admin_allowed() then raise exception 'ADMIN_NOT_AUTHORIZED'; end if;
 with matched as materialized (
 select a.user_id alumni_id,p.full_name name,p.approval_status,p.enrollment_status,coalesce(p.graduation_year::text,a.graduation_year) graduation_year,
 a.company,a.job,a.employment_status,a.skills,a.mentoring_topics,a.contact_allowed,a.career_mail_enabled,a.alumni_news_mail_enabled,
 a.profile_links_visible, num_nonnulls(a.linkedin_url,a.github_url,a.tech_blog_url) as profile_link_count,
 a.updated_at,case when a.is_visible then 'APPROVED' else 'HIDDEN' end status
 from public.alumni_profiles a join public.profiles p on p.user_id=a.user_id
 where p.signup_type<>'staff'
 and (coalesce(p_year,'')='' or coalesce(p.graduation_year::text,a.graduation_year)=p_year)
 and (coalesce(p_visibility,'')='' or (case when a.is_visible then 'APPROVED' else 'HIDDEN' end)=p_visibility)
 and (coalesce(p_employment,'')='' or coalesce(a.employment_status,'')=p_employment)
 and (coalesce(p_consent,'')='' or case p_consent when 'unset' then nullif(btrim(a.career_mail_enabled),'') is null
 when 'yes' then lower(a.career_mail_enabled) in ('true','1','yes','on') when 'no' then lower(a.career_mail_enabled) in ('false','0','no','off') else false end)
 and (coalesce(p_search,'')='' or position(lower(left(p_search,100)) in lower(concat_ws(' ',p.full_name,p.email,p.mobile_phone,a.company,a.job,a.skills,a.mentoring_topics)))>0)
 ), paged as (select * from matched order by updated_at desc,alumni_id limit n offset o)
 select jsonb_build_object('total',(select count(*) from matched),'rows',coalesce((select jsonb_agg(to_jsonb(t)) from paged t),'[]'::jsonb),
 'employment_values',(select coalesce(jsonb_agg(distinct employment_status) filter(where nullif(employment_status,'') is not null),'[]'::jsonb) from public.alumni_profiles),
 'companies',(select count(distinct lower(btrim(company))) from matched where nullif(btrim(company),'') is not null),
 'mentor_count',(select count(*) from matched where nullif(btrim(mentoring_topics),'') is not null and lower(contact_allowed) in ('true','1','yes','on')))
 into r;return r;
end $$;
