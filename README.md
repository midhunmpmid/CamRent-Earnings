# Camera rentals

## 1. Supabase (database and login)
1. Create a project at supabase.com.
2. SQL Editor: paste all of `schema.sql` and run it.
3. Authentication > Users > Add user: your email and password (tick auto confirm).
4. Authentication > Sign In / Providers: turn off "Allow new users to sign up".
5. Project Settings > API: copy the Project URL and publishable (anon) key into `public/config.js`.
   This key is meant to be public. Never use the secret / service_role key.

## 2. GitHub
Create an empty repository on github.com, then in this folder:

    git init
    git add .
    git commit -m "Camera rental app"
    git branch -M main
    git remote add origin https://github.com/YOUR-NAME/camera-rental.git
    git push -u origin main

## 3. Netlify (hosting and auto deploy)
Add new project > Import an existing project > GitHub > pick the repo.
Leave the build command empty; publish directory is `public`. Deploy.

Every later `git push` deploys automatically.

## On your phone
Open the Netlify address, then use "Add to Home screen" from the browser menu.
