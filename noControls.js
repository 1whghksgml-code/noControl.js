// NAME: No Controls
// AUTHORS: OhItsTom, Podpah
// DESCRIPTION: F8 키로 타이틀바를 완전히 숨기거나 되살립니다.

(async function noControls() {
    if (!Spicetify.CosmosAsync || !Spicetify.Platform.UpdateAPI || !Spicetify.Platform.ControlMessageAPI) {
        setTimeout(noControls, 10);
        return;
    }

    // 스타일 요소 생성
    const style = document.createElement("style");
    style.id = "no-controls-style";
    document.head.appendChild(style);

    const TARGET_HEIGHT = 1;
    const DEFAULT_HEIGHT = 32;
    let titlebarEnabled = false; // 시작 시 숨김 상태
    let intervalId = null;

    // CSS 업데이트 함수 (시각적 제거)
    const updateVisuals = (hide) => {
        if (hide) {
            style.innerHTML = `
                html > body::after { display: none !important; }
                .Root__globalNav { padding-inline: 8px !important; }
                .Titlebar, 
                .main-titleBar-container,
                div[class*="titlebar"] { 
                    display: none !important; 
                    height: 0 !important; 
                    visibility: hidden !important; 
                }
            `;
        } else {
            style.innerHTML = "";
        }
    };

    const applyTitlebarState = (height) => {
        const api = Spicetify.Platform.ControlMessageAPI;
        
        // 1. API를 통한 높이 및 버튼 제어
        if (api?._updateUiClient) {
            if (api._updateUiClient.updateTitlebarHeight) {
                api._updateUiClient.updateTitlebarHeight({ height: height });
            }
            if (api._updateUiClient.setButtonsVisibility) {
                api._updateUiClient.setButtonsVisibility(height === DEFAULT_HEIGHT);
            }
        }

        // 2. Cosmos 메시지 전송
        Spicetify.CosmosAsync.post("sp://messages/v1/container/control", {
            type: "update_titlebar",
            height: `${height}px`
        });

        // 3. 시각적 CSS 적용
        updateVisuals(height === TARGET_HEIGHT);

        // 현재 상태 확인 (TODO 해결: 목표 높이와 같으면 true 반환)
        return api?._state?.titlebarHeight === height;
    };

    const startEnforcement = (target) => {
        if (intervalId) clearInterval(intervalId);
        
        applyTitlebarState(target);
        
        intervalId = setInterval(() => {
            const isCorrect = applyTitlebarState(target);
            // 상태가 안정화되었거나 1px로 고정되었다면 인터벌 종료
            if (isCorrect) {
                clearInterval(intervalId);
                intervalId = null;
            }
        }, 200);

        // 5초 후 강제 종료
        setTimeout(() => {
            if (intervalId) {
                clearInterval(intervalId);
                intervalId = null;
            }
        }, 5000);
    };

    // 초기 실행: 숨김 모드
    startEnforcement(TARGET_HEIGHT);

    // F8 토글 이벤트
    document.addEventListener("keydown", (event) => {
        if (event.key !== "F8") return;

        titlebarEnabled = !titlebarEnabled;
        if (titlebarEnabled) {
            if (intervalId) clearInterval(intervalId);
            applyTitlebarState(DEFAULT_HEIGHT);
            console.log("Titlebar restored");
        } else {
            startEnforcement(TARGET_HEIGHT);
            console.log("Titlebar hidden");
        }
    });

    // 전체화면 감지
    const handleFullscreenChange = () => {
        if (!titlebarEnabled) startEnforcement(TARGET_HEIGHT);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
})();
