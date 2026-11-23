import { defineWebPlugin } from '@agent-crew/plugin-sdk/web';
import { GithubNewTask } from './GithubNewTask';
import { GithubTab } from './GithubTab';

export default defineWebPlugin({ Tab: GithubTab, NewTask: GithubNewTask });
