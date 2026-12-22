from django.contrib import admin
from .models import Workbook, RunbookEntry, DocRepository, DocPage, DocSection


@admin.register(Workbook)
class WorkbookAdmin(admin.ModelAdmin):
    list_display = ("issue", "status", "author", "updated_at")
    list_filter = ("status",)


admin.site.register(RunbookEntry)
admin.site.register(DocRepository)
admin.site.register(DocPage)
admin.site.register(DocSection)