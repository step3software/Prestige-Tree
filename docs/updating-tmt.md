# Updating The Modding Tree

This tutorial assumes that you have used [the Getting Started Tutorial](getting-started.md), and are using Github Desktop and VSCode for your mod.

For Civ Prestige Tree, create a dedicated feature branch/worktree from `step3software/Prestige-Tree` `main` before trying an update. Publish the verified result as a PR to `main`; upstream integration must preserve this project's game rules, saves and licenses. Verify the upstream repository and its actual default branch separately.

Here's what you have to do when there's a TMT update:

1. Look at the changelog. It will warn you if the update will break anything or require any changes. Decide if you want to try to update.

2. Open Github Desktop, and at the top middle, click "fetch origin". This will make Github Desktop get information about the update. 

3. Under "current branch", select your dedicated feature branch created from `main`, then choose a branch to merge into that feature branch.

4. Select the verified upstream default branch and merge it into your feature branch. If there are conflicts, resolve them with the following steps.

5. A conflict happens when the things you're trying to merge have both made changes in the same place. Click "open in Visual Studio Code" next to the first file. 

6. Scroll down through the file, and look for the parts highlighted in red and green. One of these is your code, and the other is some code that will be modified by the update. Do your best to try to edit things to keep the updated changes, but keep your content.

7. Continue to do this for all remaining changes.

8. Do any other changes required by the update, run the game, fix issues, etc.
