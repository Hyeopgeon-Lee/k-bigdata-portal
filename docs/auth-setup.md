# 포털 Supabase Auth 운영

운영 도메인: https://portal.k-bigdata.kr/  
Supabase 프로젝트: \`k-bigdata-portal\` (\`zjsindkakjfzmjgrkaou\`)

## 학습 접근 정책

메인과 서비스 안내는 공개입니다. 코딩, 실기, NCP, 기술면접, 개발 공식문서, IT 자격증 페이지는 현재 URL에서 로그인한 뒤 서버의 portal_learning_access 판정에 따라 열립니다. 브라우저의 기존 학습 기록도 동일 판정을 따릅니다. 기존 기록은 기기 단위이며 같은 브라우저를 쓰는 승인 사용자 간 소유자를 구분할 수 없습니다.

## 준비 상태

- Resend 발송 도메인: \`noreply.k-bigdata.kr\` (Verified)
- Supabase Custom SMTP: \`smtp.resend.com:465\`, 사용자 \`resend\`, 발신 \`noreply@noreply.k-bigdata.kr\`
- Email provider / Confirm email: ON
- Site URL: \`https://portal.k-bigdata.kr\`
- Redirect URL: \`https://portal.k-bigdata.kr/**\`
- 브라우저 클라이언트는 **publishable key**만 사용하며 \`service_role\`/secret key는 금지.

## 회원가입부터 승인까지

1. \`portal.k-bigdata.kr\`에서 이름·학번·이메일·비밀번호 가입.
2. 확인 메일의 링크를 클릭하고 포털로 돌아와 로그인.
3. \`register_portal_member\`가 검증된 계정에 profile/pending/student를 생성.
4. \`start_portal_session\`이 Auth JWT의 \`session_id\`에 90일 포털 이용 만료 시간을 연결.
5. 슈퍼 관리자만 학생 명단을 조회하고 가입 승인/재학·휴학·자퇴·졸업을 변경. 공개 포털 학습 화면과는 별개입니다.
6. 승인된 재학생은 학습 데이터 읽기/쓰기, 승인된 휴학생은 읽기만 허용.
7. 자퇴/졸업/미승인 계정에는 학습 Data API 권한 없음.

## 교수 슈퍼 관리자 최초 부여

교수 계정 \`hglee67@kopo.ac.kr\`은 학번 없이 가입할 수 있지만, 이메일 인증만으로 자동으로 관리자 역할이 되지 않습니다.
이메일 인증 및 최초 로그인으로 \`public.profiles\` 레코드가 생긴 후, **Supabase SQL Editor에서 신뢰할 수 있는 운영자만** 아래 블록을 실행하십시오.

\`\`\`sql
do $$
declare v_user_id uuid;
begin
  select id into v_user_id from auth.users
  where lower(email) = 'hglee67@kopo.ac.kr'
    and email_confirmed_at is not null;
  if v_user_id is null then
    raise exception 'PROFESSOR_EMAIL_NOT_CONFIRMED';
  end if;
  if not exists(select 1 from public.profiles where user_id=v_user_id
    and lower(email)='hglee67@kopo.ac.kr') then
    raise exception 'PROFESSOR_PROFILE_NOT_FOUND';
  end if;
  update public.profiles
     set approval_status='approved',enrollment_status='enrolled',updated_at=now()
   where user_id=v_user_id;
  insert into public.account_roles(user_id,role)
  values(v_user_id,'super_admin')
  on conflict(user_id) do update set role='super_admin';
end $$;
\`\`\`

적용 후 교수 계정으로 새로 로그인하여 \`내 계정 → 학생 계정 관리\`를 확인합니다.

## 보안 경계

- 90일 포털 세션은 \`private.portal_sessions\`에 별도 보관됩니다. Supabase Auth refresh token 자동갱신이 90일 권한을 늘리는 것은 아닙니다.
- 권한은 \`auth.uid()\` 및 서버 DB 함수/RLS에서 확인합니다. 프론트엔드의 관리자 표시 여부는 편의 기능일 뿐입니다.
- GitHub Pages는 **정적 파일이 공개되는 호스팅**입니다. 브라우저 인증 레이어만으로 HTML/JS/문항 데이터를 비공개로 만들 수 없습니다. 실질적인 사내/학내 전용 콘텐츠는 인증 가능한 서버 또는 접근 제어 프록시로 이동해야 합니다.
- 기존 기기 로컬 저장 학습 기록은 아직 Supabase DB로 자동 동기화되지 않습니다.
- 실제 회원가입→이메일 수신→학생 승인→로그인→학습 저장의 브라우저 실증은 배포 후 필요합니다.

## 다중 교수 관리자 (교수 관리)

신규 교수의 가입은 최고 관리자가 **관리자 홈 → 교수 관리**에서 사전 등록합니다. 이름만 먼저 등록할 수 있고, 학과 부임 후 실제 이메일을 등록합니다. 로그인 화면의 **교수 회원가입**을 이용하고 이메일 인증을 완료한 후 로그인하면 서버가 등록 이메일과 계정 ID를 연결합니다. 기존 학생·졸업생 계정을 교수 계정으로 자동 변경하지 않습니다.

- 기존 최고 관리자는 그대로 유지합니다. 교수 관리, 전역 알림 설정, 운영 DB 지표, 계정 영구 삭제는 최고 관리자 전용입니다.
- 교수 관리자 권한은 서버의 인증된 계정, 등록된 이메일, 활성 상태와 포털 세션을 모두 확인합니다. 비활성화하면 권한과 메일 수신을 중지하고 세션을 폐기합니다.
- 다섯 메일 종류는 교수별로 설정합니다. 가입 전 수신은 실제 이메일 소유를 최고 관리자가 직접 확인한 경우만 허용합니다. 기존 학생 개인 메일 수신 대상과 시간은 그대로입니다.
- 기존 가입 알림, 자율학습 종합 현황, 주간 학급 학습, READY 점검 로그는 보존하고 수신자별로 분리합니다. 실제 발송 여부는 기존 기능의 활성화 상태를 따릅니다. 졸업생 게시물 승인 자동발송은 기존에 호출하지 않는 경로이므로 이 변경으로 재활성화하지 않습니다.
- 배포 순서: DB 스키마/기존 최고 관리자 확인 및 마이그레이션 → 변경한 Edge Functions(공유 모듈 포함) → 정적 페이지/JS. 운영 중 실제 가입, 메일 전송은 테스트 계정 및 별도 승인 하에 확인합니다.
