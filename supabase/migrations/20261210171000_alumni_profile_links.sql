-- Additive only: preserve existing data and keep direct table permissions unchanged.
alter table public.alumni_profiles
 add column linkedin_url text,
 add column github_url text,
 add column tech_blog_url text,
 add column profile_links_visible boolean not null default false,
 add constraint alumni_linkedin_url_valid check (linkedin_url is null or (length(linkedin_url) <= 500 and linkedin_url like 'https://%')),
 add constraint alumni_github_url_valid check (github_url is null or (length(github_url) <= 500 and github_url like 'https://%')),
 add constraint alumni_tech_blog_url_valid check (tech_blog_url is null or (length(tech_blog_url) <= 500 and tech_blog_url like 'https://%'));
