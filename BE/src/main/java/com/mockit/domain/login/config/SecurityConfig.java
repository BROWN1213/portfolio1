package com.mockit.domain.login.config;

import com.mockit.domain.login.service.KakaoOAuth2UserService;
import com.mockit.domain.login.web.OAuth2LoginSuccessHandler;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@RequiredArgsConstructor
public class SecurityConfig {

    private final KakaoOAuth2UserService kakaoOAuth2UserService;
    private final OAuth2LoginSuccessHandler oAuth2LoginSuccessHandler;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                // (1) CSRF: API/로그아웃/로그인 경로는 제외
                .csrf(csrf -> csrf.ignoringRequestMatchers(
                        "/api/**", "/logout", "/login/**", "/oauth2/**"
                ))

                // (2) 공개 경로 확장: /login/**, /login/oauth2/**, /error, 정적 리소스
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(
                                "/", "/error",
                                "/login", "/login/**",
                                "/oauth2/**", "/login/oauth2/**",
                                "/api/auth/me",
                                "/v3/api-docs/**", "/swagger-ui/**",
                                "/css/**", "/js/**", "/images/**", "/favicon.ico"
                        ).permitAll()
                        .anyRequest().authenticated()
                )

                // (3) OAuth2 로그인 설정
                .oauth2Login(oauth -> oauth
                        .loginPage("/login")
                        .userInfoEndpoint(u -> u.userService(kakaoOAuth2UserService))
                        .successHandler(oAuth2LoginSuccessHandler)
                        // 실패시 다시 로그인 페이지로 (루프 방지)
                        .failureUrl("/login?error")
                )

                // (4) 로그아웃 허용
                .logout(logout -> logout
                        .logoutUrl("/logout")
                        .logoutSuccessUrl("/")
                        .invalidateHttpSession(true)
                        .deleteCookies("JSESSIONID", "ACCESS_TOKEN", "REFRESH_TOKEN")
                        .permitAll()
                );

        return http.build();
    }
}