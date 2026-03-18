# GitHub에 올리기

로컬에 `main` 브랜치와 첫 커밋이 있습니다. 아래만 진행하면 됩니다.

## 1. GitHub에서 새 저장소 만들기
- https://github.com/new  
- Repository name 예: `SmartFarm-Project`  
- **Add a README** 는 체크 해제 (이미 로컬에 커밋 있음)

## 2. 원격 추가 후 푸시 (HTTPS)
```powershell
cd D:\WorkSpace\Study\MyCode\Cursor\SmartFarm-Project
git remote add origin https://github.com/본인아이디/저장소이름.git
git push -u origin main
```
- 로그인 창 또는 Personal Access Token 입력이 나오면 GitHub 안내에 따라 진행합니다.

## 3. SSH를 쓰는 경우
```powershell
git remote add origin git@github.com:본인아이디/저장소이름.git
git push -u origin main
```

## 제외된 항목 (`.gitignore`)
- `node_modules/`, `.env`, `.env.local`, `.next/`, `*.pem` 등은 올라가지 않습니다.
