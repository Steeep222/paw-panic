# 밀지 마냥! · Paw Panic!

[지금 플레이하기](https://paw-panic.j2dner.chatgpt.site/?lang=ko) · [English](https://paw-panic.j2dner.chatgpt.site/?lang=en) · [日本語](https://paw-panic.j2dner.chatgpt.site/?lang=ja) · [简体中文](https://paw-panic.j2dner.chatgpt.site/?lang=zh) · [Español](https://paw-panic.j2dner.chatgpt.site/?lang=es)

황금 생선을 향해 달리며 친구를 밀치고 바나나로 길을 막는 픽셀 고양이 레이스입니다. 닉네임과 고양이를 고르고 **방 만들기**를 누르세요. 초대 링크나 여섯 자리 코드를 친구와 공유한 뒤 방장이 코스를 고르고 출발합니다. 방 하나에 온라인 2~8명, 한 PC에서 화면 분할 2인, 혼자 연습을 지원합니다.

| 모드 | 이동 | 점프 | 밀치기 | 바나나 |
| --- | --- | --- | --- | --- |
| 온라인 / 연습 | ← → 또는 A D | Space, ↑ 또는 W | Z | X |
| 한 PC 1P | A D | W | F | G |
| 한 PC 2P | ← → | ↑ | K | L |

점프를 길게 눌러 높이 뛰세요. 발판 끝에서 조금 일찍 점프하면 착지 후 다시 뛸 여유가 생깁니다. 노란 발판은 밟으면 무너지고 보라색 발판은 막대가 다 줄면 사라집니다. 빨간 경고를 확인하고 가시와 상자, 복어를 피하세요. 깃발에 착지하면 거기부터 다시 시작합니다. 제한 시간은 90초이며 첫 완주자가 나오면 남은 시간이 최대 15초로 줄어듭니다.

## Play

Race 2–8 friends online, play on a shared keyboard or practice solo. Enter different nicknames and share the invite link or six-character room code. The host selects a course and starts the race. Hold jump for height. Shove nearby cats every 2.6 seconds and drop a banana on the ground every 5.2 seconds. Reach the golden fish first. Players who run out of time are ranked by position.

## Run locally

Use Node.js 24 with the built-in SQLite module. No dependency install or account is required.

```sh
node server.mjs
```

Open [the local game](http://127.0.0.1:39581/) in two tabs and use different names. The local server binds to loopback and keeps rooms in memory until shutdown. To check all three routes, both abilities and multiplayer synchronization, run this in a second terminal.

```sh
node test.mjs
```

## Architecture

- Plain JavaScript, Canvas and Web Audio. The artwork is drawn programmatically. The interface supports Korean, English, Japanese, Simplified Chinese and Spanish.
- Run `node build.mjs --build` to create `dist/server/index.js`, a module Worker with a D1 binding named `DB`. Apply `schema.sql` to that database before deploying. The Worker serves both the game and the room API.
- The server coordinates lobby membership, course selection, start times, player snapshots and finish times. Clients simulate movement locally. Network latency affects interactions and finish times. This is a casual game with client-reported movement.
- Room codes are shared invitations. Anyone with a code can join an open lobby. Use a nickname. Inactive rooms expire after six hours and stale records are pruned on new room creation.

The bundled Jua font subset is distributed under the [SIL Open Font License 1.1](font-license.txt).
